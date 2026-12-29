import base64
import json
import os
import queue
import threading
import time
import numpy as np

try:
    import pedalboard
    PEDALBOARD_AVAILABLE = True
except Exception as _pb_err:
    pedalboard = None
    PEDALBOARD_AVAILABLE = False


PRIORITY_KEYWORDS = (
    "guitar rig",
    "amplitube",
    "tonex",
    "neural dsp",
    "archetype",
    "bias fx",
    "bias amp",
    "helix",
    "th-u",
    "s-gear",
    "mercuriall",
    "stl",
    "bogren",
    "nam",
)

VENDOR_RULES = (
    ("guitar rig", "Native Instruments"),
    ("amplitube", "IK Multimedia"),
    ("tonex", "IK Multimedia"),
    ("neural", "Neural DSP"),
    ("archetype", "Neural DSP"),
    ("celemony", "Celemony"),
    ("melodyne", "Celemony"),
    ("helix", "Line 6"),
    ("bias", "Positive Grid"),
    ("fabfilter", "FabFilter"),
    ("valhalla", "Valhalla DSP"),
    ("izotope", "iZotope"),
    ("waves", "Waves"),
)

SNAPSHOT_SLOTS = ("clean", "blues", "citypop", "lead")


def _extract_bundle_root(path_str: str) -> str:
    """Extracts the case-preserved top-level *.vst3 bundle root from a VST3 path."""
    norm = os.path.abspath(path_str)
    parts = norm.split(os.sep)
    for i, part in enumerate(parts):
        if part.lower().endswith(".vst3"):
            return os.sep.join(parts[: i + 1])
    return norm


def _normalize_bundle_key(path_str: str) -> str:
    """Normalizes a VST3 bundle root to lowercase for deduplication."""
    return os.path.normcase(_extract_bundle_root(path_str))


def _resolve_loadable_vst3_path(path_str: str) -> str:
    """Resolves a .vst3 directory bundle on Windows to its x86_64-win .vst3 binary if needed."""
    if os.path.isfile(path_str):
        return path_str
    if os.path.isdir(path_str):
        win_dir = os.path.join(path_str, "Contents", "x86_64-win")
        if os.path.isdir(win_dir):
            expected = os.path.join(win_dir, os.path.basename(path_str))
            if os.path.isfile(expected):
                return expected
            for fn in os.listdir(win_dir):
                if fn.lower().endswith(".vst3"):
                    cand = os.path.join(win_dir, fn)
                    if os.path.isfile(cand):
                        return cand
    return path_str


def _infer_vendor(name: str, path_str: str) -> str:
    hay = f"{name} {path_str}".lower()
    for kw, vendor in VENDOR_RULES:
        if kw in hay:
            return vendor
    return "VST3 Audio Unit"


def _dbfs_from_array(arr: np.ndarray) -> float:
    if arr is None or arr.size == 0:
        return -60.0
    rms = float(np.sqrt(np.mean(np.square(arr, dtype=np.float32))))
    if rms <= 1e-6:
        return -60.0
    db = 20.0 * float(np.log10(rms))
    return max(-60.0, min(0.0, round(db, 1)))


def scan_vst3_plugins(extra_dirs=None):
    """Scans standard Windows/OS VST3 directories without duplicating bundle contents."""
    candidates = []
    seen_roots = set()

    common_files = os.environ.get("COMMONPROGRAMFILES", r"C:\Program Files\Common Files")
    local_app = os.environ.get("LOCALAPPDATA", "")
    search_dirs = [
        os.path.join(common_files, "VST3"),
        r"C:\Program Files\VST3",
    ]
    if local_app:
        search_dirs.append(os.path.join(local_app, "Programs", "Common", "VST3"))
    if extra_dirs:
        search_dirs.extend(extra_dirs)

    def add_entry(path_str: str):
        if not path_str:
            return
        bundle_root = _extract_bundle_root(path_str)
        bundle_key = os.path.normcase(bundle_root)
        if bundle_key in seen_roots:
            return
        seen_roots.add(bundle_key)

        target_path = _resolve_loadable_vst3_path(bundle_root if os.path.exists(bundle_root) else path_str)
        base_name = os.path.splitext(os.path.basename(bundle_root))[0]
        vendor = _infer_vendor(base_name, target_path)
        lower_name = base_name.lower()
        priority_rank = 99
        for idx, kw in enumerate(PRIORITY_KEYWORDS):
            if kw in lower_name:
                priority_rank = idx
                break
        is_amp = priority_rank < 99

        candidates.append({
            "id": target_path,
            "name": base_name,
            "vendor": vendor,
            "path": target_path,
            "is_amp": is_amp,
            "_rank": priority_rank,
        })

    for root_dir in search_dirs:
        if not root_dir or not os.path.isdir(root_dir):
            continue
        for cur_root, dirs, files in os.walk(root_dir):
            # Capture directory bundles (*.vst3 directories) and prune traversal into them
            bundle_dirs = [d for d in dirs if d.lower().endswith(".vst3")]
            for bdir in bundle_dirs:
                add_entry(os.path.join(cur_root, bdir))
            dirs[:] = [d for d in dirs if not d.lower().endswith(".vst3")]

            for fname in files:
                if fname.lower().endswith(".vst3"):
                    add_entry(os.path.join(cur_root, fname))

    # Also consult pedalboard's own installed_plugins registry for non-standard folders
    if PEDALBOARD_AVAILABLE:
        try:
            for p in getattr(pedalboard.VST3Plugin, "installed_plugins", []) or []:
                add_entry(p)
        except Exception:
            pass

    candidates.sort(key=lambda item: (item["_rank"], item["name"].lower()))
    for item in candidates:
        item.pop("_rank", None)
    return candidates


class VSTHostManager:
    """Thread-safe VST3 host coordinator enforcing main-thread JUCE GUI/load affinity."""

    def __init__(self, on_state_change=None, snapshot_file=None):
        self._on_state_change = on_state_change
        self._snapshot_file = snapshot_file or os.path.join(
            os.path.expanduser("~"), ".guitar_scale_tuner_vst_snapshots.json"
        )
        self._cmd_queue = queue.Queue()
        self._audio_lock = threading.Lock()
        self._state_lock = threading.Lock()

        self.plugins = scan_vst3_plugins()
        self.active_plugin = None
        self.active_info = None
        self.bypass = False
        self.loading = False
        self.editor_open = False
        self.last_error = ""
        self._needs_reset = True
        self._last_sr = 0.0
        self._close_editor_event = None

        # Telemetry updated on audio thread (numeric/bool assignments are atomic in CPython)
        self.in_db = -60.0
        self.out_db = -60.0
        self.clipped = False

        # Tone Snapshots: {slot_id: {"plugin_path": str, "plugin_name": str, "state_b64": str, "saved_at": float}}
        self.snapshots = {}
        self._load_snapshots_from_disk()

    def _emit_state_change(self):
        cb = self._on_state_change
        if callable(cb):
            try:
                cb()
            except Exception:
                pass

    def _load_snapshots_from_disk(self):
        try:
            if os.path.isfile(self._snapshot_file):
                with open(self._snapshot_file, "r", encoding="utf-8") as fh:
                    raw = json.load(fh)
                if isinstance(raw, dict):
                    valid = {}
                    for k in SNAPSHOT_SLOTS:
                        entry = raw.get(k)
                        if isinstance(entry, dict) and entry.get("plugin_path") and entry.get("state_b64"):
                            valid[k] = entry
                    self.snapshots = valid
        except Exception:
            self.snapshots = {}

    def _save_snapshots_to_disk(self):
        try:
            with open(self._snapshot_file, "w", encoding="utf-8") as fh:
                json.dump(self.snapshots, fh, indent=2)
        except Exception:
            pass

    def rescan(self):
        with self._state_lock:
            self.plugins = scan_vst3_plugins()
        self._emit_state_change()
        return self.plugins

    def validate_plugin_path(self, requested_path: str):
        """Returns canonical scanned plugin dict only if requested_path belongs to scanned VST3 inventory."""
        if not requested_path:
            return None
        req_key = _normalize_bundle_key(requested_path)
        with self._state_lock:
            for item in self.plugins:
                if _normalize_bundle_key(item["path"]) == req_key or item["id"] == requested_path:
                    return item
        return None

    def request_load_plugin(self, plugin_path: str):
        info = self.validate_plugin_path(plugin_path)
        if not info:
            with self._state_lock:
                self.last_error = f"Plugin not found in scanned VST3 list: {plugin_path}"
            self._emit_state_change()
            return False
        if not PEDALBOARD_AVAILABLE:
            with self._state_lock:
                self.last_error = "pedalboard package is unavailable in this environment."
            self._emit_state_change()
            return False
        with self._state_lock:
            self.loading = True
            self.last_error = ""
        self._emit_state_change()
        self._cmd_queue.put(("load_plugin", info))
        return True

    def request_unload_plugin(self):
        self._cmd_queue.put(("unload_plugin", None))

    def request_open_editor(self):
        if not PEDALBOARD_AVAILABLE:
            with self._state_lock:
                self.last_error = "pedalboard package is unavailable."
            self._emit_state_change()
            return False
        self._cmd_queue.put(("open_editor", None))
        return True

    def request_close_editor(self):
        ev = self._close_editor_event
        if ev is not None:
            ev.set()

    def set_bypass(self, enabled: bool):
        with self._state_lock:
            self.bypass = bool(enabled)

    def request_save_snapshot(self, slot: str):
        if slot not in SNAPSHOT_SLOTS:
            return False
        self._cmd_queue.put(("save_snapshot", slot))
        return True

    def request_load_snapshot(self, slot: str):
        if slot not in SNAPSHOT_SLOTS:
            return False
        with self._state_lock:
            if slot not in self.snapshots:
                return False
            self.loading = True
            self.last_error = ""
        self._emit_state_change()
        self._cmd_queue.put(("load_snapshot", slot))
        return True

    def _main_load_plugin_sync(self, info: dict):
        # Close editor if currently open before swapping plugin instance
        if self._close_editor_event is not None:
            self._close_editor_event.set()

        if not PEDALBOARD_AVAILABLE:
            raise RuntimeError("pedalboard is not installed")

        load_path = _resolve_loadable_vst3_path(info["path"])
        plugin = pedalboard.load_plugin(load_path, initialization_timeout=15.0)
        if not getattr(plugin, "is_effect", True):
            raise RuntimeError(f"{info['name']} is not a VST3 audio effect plugin.")

        with self._audio_lock:
            self.active_plugin = plugin
            self.active_info = dict(info)
            self._needs_reset = True

        with self._state_lock:
            self.loading = False
            self.last_error = ""

    def run_main_thread_loop(self, stop_event: threading.Event):
        """
        Runs on threading.main_thread(). Executes VST3 plugin loading, raw_state serialization,
        and native JUCE show_editor(close_event) windows without blocking asyncio/PortAudio.
        """
        while not stop_event.is_set():
            try:
                cmd, payload = self._cmd_queue.get(timeout=0.1)
            except queue.Empty:
                continue

            if cmd == "load_plugin":
                info = payload
                try:
                    self._main_load_plugin_sync(info)
                except Exception as exc:
                    with self._state_lock:
                        self.loading = False
                        self.last_error = f"VST3 Load Failed ({info.get('name', '?')}): {exc}"
                self._emit_state_change()

            elif cmd == "unload_plugin":
                if self._close_editor_event is not None:
                    self._close_editor_event.set()
                with self._audio_lock:
                    self.active_plugin = None
                    self.active_info = None
                    self._needs_reset = True
                with self._state_lock:
                    self.loading = False
                    self.last_error = ""
                self._emit_state_change()

            elif cmd == "open_editor":
                plugin = self.active_plugin
                if plugin is None:
                    with self._state_lock:
                        self.last_error = "Load a VST3 plugin first before opening the editor."
                    self._emit_state_change()
                    continue

                close_ev = threading.Event()
                self._close_editor_event = close_ev
                with self._state_lock:
                    self.editor_open = True
                    self.last_error = ""
                self._emit_state_change()

                try:
                    # Blocks main thread cleanly while audio & WS continue on background threads.
                    # Stops immediately when user clicks window X OR close_ev.set() is called.
                    plugin.show_editor(close_ev)
                except Exception as exc:
                    with self._state_lock:
                        self.last_error = f"Editor Error: {exc}"
                finally:
                    self._close_editor_event = None
                    with self._state_lock:
                        self.editor_open = False
                    self._emit_state_change()

            elif cmd == "save_snapshot":
                slot = payload
                plugin = self.active_plugin
                info = self.active_info
                if plugin is None or info is None:
                    with self._state_lock:
                        self.last_error = "Load a VST3 plugin before saving a snapshot."
                    self._emit_state_change()
                    continue
                try:
                    with self._audio_lock:
                        raw_bytes = bytes(plugin.raw_state)
                    b64 = base64.b64encode(raw_bytes).decode("ascii")
                    with self._state_lock:
                        self.snapshots[slot] = {
                            "plugin_path": info["path"],
                            "plugin_name": info["name"],
                            "state_b64": b64,
                            "saved_at": int(time.time()),
                        }
                        self.last_error = ""
                    self._save_snapshots_to_disk()
                except Exception as exc:
                    with self._state_lock:
                        self.last_error = f"Snapshot Save Failed: {exc}"
                self._emit_state_change()

            elif cmd == "load_snapshot":
                slot = payload
                with self._state_lock:
                    entry = dict(self.snapshots.get(slot) or {})
                if not entry:
                    with self._state_lock:
                        self.loading = False
                    self._emit_state_change()
                    continue

                try:
                    cur_info = self.active_info
                    need_reload = (
                        self.active_plugin is None
                        or cur_info is None
                        or _normalize_bundle_key(cur_info["path"]) != _normalize_bundle_key(entry["plugin_path"])
                    )
                    if need_reload:
                        target_info = self.validate_plugin_path(entry["plugin_path"])
                        if not target_info:
                            raise RuntimeError(f"Snapshot plugin missing: {entry['plugin_name']}")
                        self._main_load_plugin_sync(target_info)

                    raw_bytes = base64.b64decode(entry["state_b64"].encode("ascii"))
                    with self._audio_lock:
                        self.active_plugin.raw_state = raw_bytes
                        self._needs_reset = True
                    with self._state_lock:
                        self.loading = False
                        self.last_error = ""
                except Exception as exc:
                    with self._state_lock:
                        self.loading = False
                        self.last_error = f"Snapshot Recall Failed: {exc}"
                self._emit_state_change()

    def process_block(self, di_mono: np.ndarray, sample_rate: float):
        """
        Non-blocking real-time block processor.
        Takes mono DI float32 (N,) and returns (wet_stereo_Nx2, in_db, out_db, clipped).
        Falls back immediately to dry stereo if plugin is bypassed, unloaded, or currently swapping.
        """
        di = np.asarray(di_mono, dtype=np.float32)
        n_frames = di.shape[0]
        in_db = _dbfs_from_array(di)
        self.in_db = in_db

        plugin = self.active_plugin
        if self.bypass or plugin is None or n_frames == 0:
            dry_stereo = np.column_stack((di, di)).astype(np.float32, copy=False)
            self.out_db = in_db
            self.clipped = bool(np.max(np.abs(dry_stereo)) > 0.99) if n_frames > 0 else False
            return dry_stereo, in_db, in_db, self.clipped

        if not self._audio_lock.acquire(blocking=False):
            dry_stereo = np.column_stack((di, di)).astype(np.float32, copy=False)
            self.out_db = in_db
            self.clipped = False
            return dry_stereo, in_db, in_db, False

        try:
            reset_flag = self._needs_reset or (abs(float(sample_rate) - self._last_sr) > 1.0)
            stereo_in = np.stack((di, di), axis=0)  # (2, N)
            wet = plugin.process(
                stereo_in,
                float(sample_rate),
                buffer_size=n_frames,
                reset=reset_flag,
            )
            self._needs_reset = False
            self._last_sr = float(sample_rate)

            wet_arr = np.asarray(wet, dtype=np.float32)
            if wet_arr.ndim == 1:
                wet_stereo = np.column_stack((wet_arr, wet_arr))
            elif wet_arr.shape[0] == 2:
                wet_stereo = wet_arr.T
            elif wet_arr.shape[0] == 1:
                ch = wet_arr[0]
                wet_stereo = np.column_stack((ch, ch))
            elif wet_arr.ndim == 2 and wet_arr.shape[1] == 2:
                wet_stereo = wet_arr
            else:
                ch0 = wet_arr.reshape(-1)[:n_frames]
                wet_stereo = np.column_stack((ch0, ch0))

            # Ensure exact frame match for PortAudio output buffer
            if wet_stereo.shape[0] < n_frames:
                pad = np.zeros((n_frames - wet_stereo.shape[0], 2), dtype=np.float32)
                wet_stereo = np.vstack((wet_stereo, pad))
            elif wet_stereo.shape[0] > n_frames:
                wet_stereo = wet_stereo[:n_frames, :]

            peak = float(np.max(np.abs(wet_stereo))) if wet_stereo.size > 0 else 0.0
            clipped = peak > 0.99
            if peak > 0.995:
                wet_stereo = np.clip(wet_stereo, -0.995, 0.995)

            out_db = _dbfs_from_array(wet_stereo)
            self.out_db = out_db
            self.clipped = clipped
            return wet_stereo.astype(np.float32, copy=False), in_db, out_db, clipped
        except Exception as exc:
            self.last_error = f"VST3 Audio Error: {exc}"
            dry_stereo = np.column_stack((di, di)).astype(np.float32, copy=False)
            self.out_db = in_db
            self.clipped = False
            return dry_stereo, in_db, in_db, False
        finally:
            self._audio_lock.release()

    def get_state_dict(
        self,
        amp_mode="off",
        in_ch=0,
        block_size=128,
        rec_source="both",
        max_in_channels=2,
        max_out_channels=2,
    ):
        with self._state_lock:
            snap_summary = {
                slot: {
                    "saved": slot in self.snapshots,
                    "plugin_name": (self.snapshots[slot]["plugin_name"] if slot in self.snapshots else ""),
                }
                for slot in SNAPSHOT_SLOTS
            }
            return {
                "type": "vst_state",
                "pedalboard_available": PEDALBOARD_AVAILABLE,
                "amp_mode": amp_mode,
                "bypass": self.bypass,
                "loading": self.loading,
                "editor_open": self.editor_open,
                "error": self.last_error,
                "active_plugin": dict(self.active_info) if self.active_info else None,
                "plugins": [dict(p) for p in self.plugins],
                "snapshots": snap_summary,
                "hw": {
                    "input_channel": int(in_ch),
                    "block_size": int(block_size),
                    "rec_source": str(rec_source),
                    "max_in_channels": int(max_in_channels),
                    "max_out_channels": int(max_out_channels),
                },
            }
