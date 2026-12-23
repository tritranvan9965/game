// Companion GDScript builders for 1:1 Web parity in the Godot 4.7 export:
// - Persistent SoundEngine autoload (sound_engine.gd) with 16 room/menu ambience soundscapes, 3 BGM modes & 31 SFX WAVs
// - Title Screen live animated Hanoi window diorama (title_diorama.gd)
// - Interactive 15-node Hanoi 1945 Route Map & transition animator (route_map_ui.gd)
// - 3 full-screen illustrated animated cinematics (cinematic_ui.gd)
// - Bottom-anchored Undertale-style Dialogue / Encounter UI with typewriter & 4 command tabs (dialogue_ui.gd)
// - Exact Web-layout HUD Overlay with cached styles & FOCUS_NONE buttons (hud_ui.gd)
// - Chapter History illustrated chronicle modal (chapter_history_ui.gd)
//
// Strict Godot 4.7 hygiene:
// - Tab-only indentation
// - Zero inline lambdas (func()
// - Zero const Color("#...")
// - Balanced delimiters and closed quotes
// - Guarded Variant/Dictionary/Array casts

export function buildSoundEngineGd(): string {
  return `extends Node

const SAMPLE_RATE: int = 16000

const AMBIENCE_MAP: Dictionary = {
\t"ch1_gac_tro": "attic_rain_lamp",
\t"ch1_pho_dem": "curfew_alley",
\t"ch1_ngo_cho": "drain_printshop",
\t"ch2_rap_hat": "theater_murmur",
\t"ch2_pho_noi_thanh": "boulevard_day",
\t"ch2_xuong_may": "foundry_forge",
\t"ch2_cho_hom": "market_bazaar",
\t"ch2_truong_hoc": "schoolyard_breeze",
\t"ch2_nha_hat_lon": "rally_tension",
\t"ch3_xuat_quan": "uprising_dawn",
\t"ch3_trang_tien": "lake_march",
\t"ch3_bao_an_binh": "barricade_standoff",
\t"ch3_phu_kham_sai": "palace_courtyard",
\t"ch3_dem_19_8": "victory_lantern_night",
\t"ch3_ba_dinh": "ba_dinh_solemn",
}

var _bgm_player: AudioStreamPlayer
var _amb_player: AudioStreamPlayer
var _water_player: AudioStreamPlayer
var _accent_player: AudioStreamPlayer
var _sfx_pool: Array[AudioStreamPlayer] = []
var _sfx_idx: int = 0

var _amb_cache: Dictionary = {}
var _bgm_cache: Dictionary = {}
var _sfx_cache: Dictionary = {}

var _cur_amb_mode: String = "quiet"
var _cur_bgm_mode: String = ""
var _accent_timer: float = 1.1
var _accent_step: int = 0
var _whisper_cooldown: float = 0.0
var _rng := RandomNumberGenerator.new()

func _ready() -> void:
\tprocess_mode = Node.PROCESS_MODE_ALWAYS
\t_rng.seed = 19450819
\tAudioServer.set_bus_mute(0, false)
\tAudioServer.set_bus_volume_db(0, 0.0)

\t_bgm_player = AudioStreamPlayer.new()
\t_bgm_player.name = "BgmPlayer"
\tadd_child(_bgm_player)

\t_amb_player = AudioStreamPlayer.new()
\t_amb_player.name = "AmbiencePlayer"
\tadd_child(_amb_player)

\t_water_player = AudioStreamPlayer.new()
\t_water_player.name = "WaterPlayer"
\tadd_child(_water_player)

\t_accent_player = AudioStreamPlayer.new()
\t_accent_player.name = "AccentPlayer"
\tadd_child(_accent_player)

\tfor i in range(8):
\t\tvar p := AudioStreamPlayer.new()
\t\tp.name = "SfxVoice_%d" % i
\t\tadd_child(p)
\t\t_sfx_pool.append(p)

\t# Pre-bake common UI & footstep SFX so first clicks and steps never hitch
\tfor pre in ["ui_click", "paper", "tab_switch", "modal_open", "modal_close", "step_walk", "step_plank", "step_npc", "distract_clatter", "silent_on", "silent_off", "whisper"]:
\t\t_get_sfx_stream(pre)

\tGameState.settings_changed.connect(sync_settings)
\tsync_settings()

func _process(delta: float) -> void:
\tif _whisper_cooldown > 0.0:
\t\t_whisper_cooldown -= delta
\tif _cur_amb_mode == "quiet" or not GameState.bgm_enabled:
\t\treturn
\t_accent_timer -= delta
\tif _accent_timer <= 0.0:
\t\t_trigger_ambience_accent()

func sync_settings() -> void:
\tvar bgm_gain: float = GameState.bgm_volume if GameState.bgm_enabled else 0.0
\tif _bgm_player != null:
\t\t_bgm_player.volume_db = linear_to_db(clampf(bgm_gain * 0.24, 0.0001, 1.0))
\t\tif not GameState.bgm_enabled and _bgm_player.playing:
\t\t\t_bgm_player.stop()
\t\telif GameState.bgm_enabled and _cur_bgm_mode != "" and not _bgm_player.playing:
\t\t\tset_bgm(_cur_bgm_mode)
\tif _amb_player != null:
\t\t_amb_player.volume_db = linear_to_db(clampf(bgm_gain * 0.85, 0.0001, 1.0))
\t\tif not GameState.bgm_enabled and _amb_player.playing:
\t\t\t_amb_player.stop()
\t\telif GameState.bgm_enabled and _cur_amb_mode != "quiet" and not _amb_player.playing:
\t\t\tvar m: String = _cur_amb_mode
\t\t\t_cur_amb_mode = ""
\t\t\tset_ambience_mode(m)
\tif _water_player != null and not GameState.bgm_enabled and _water_player.playing:
\t\t_water_player.stop()
\tif _accent_player != null:
\t\t_accent_player.volume_db = linear_to_db(clampf(bgm_gain * 0.72, 0.0001, 1.0))

func ambience_for_room(rid: String) -> String:
\treturn str(AMBIENCE_MAP.get(rid, "quiet"))

func set_water_proximity(vol01: float) -> void:
\tif _water_player == null:
\t\treturn
\tvar v: float = clampf(vol01, 0.0, 1.0)
\tif not GameState.bgm_enabled or v <= 0.02:
\t\tif _water_player.playing:
\t\t\t_water_player.stop()
\t\treturn
\tif _water_player.stream == null:
\t\t_water_player.stream = _get_amb_stream("water_lap")
\t_water_player.volume_db = linear_to_db(clampf(GameState.bgm_volume * v * 0.78, 0.0001, 1.0))
\tif not _water_player.playing:
\t\t_water_player.play()

func set_ambience_mode(mode: String) -> void:
\tvar clean_mode: String = mode if mode != "" else "quiet"
\tif clean_mode == _cur_amb_mode and (_amb_player != null and (_amb_player.playing or clean_mode == "quiet")):
\t\treturn
\t_cur_amb_mode = clean_mode
\t_accent_timer = _next_accent_delay(clean_mode)
\tif _amb_player == null:
\t\treturn
\tif clean_mode == "quiet" or not GameState.bgm_enabled:
\t\t_amb_player.stop()
\t\treturn
\t_amb_player.stream = _get_amb_stream(clean_mode)
\t_amb_player.volume_db = linear_to_db(clampf(GameState.bgm_volume * 0.85, 0.0001, 1.0))
\t_amb_player.play()

func set_bgm(mode: String) -> void:
\t_cur_bgm_mode = mode
\tif _bgm_player == null:
\t\treturn
\tif mode == "" or not GameState.bgm_enabled:
\t\t_bgm_player.stop()
\t\treturn
\t_bgm_player.stream = _get_bgm_stream(mode)
\t_bgm_player.volume_db = linear_to_db(clampf(GameState.bgm_volume * 0.24, 0.0001, 1.0))
\t_bgm_player.play()

func stop_bgm() -> void:
\t_cur_bgm_mode = ""
\tif _bgm_player != null:
\t\t_bgm_player.stop()

func play_sfx(sfx_name: String, pitch: float = 1.0) -> void:
\tplay_sfx_vol(sfx_name, 1.0, pitch)

func play_sfx_vol(sfx_name: String, vol_scale: float = 1.0, pitch: float = 1.0) -> void:
\tif not GameState.sfx_enabled or _sfx_pool.is_empty():
\t\treturn
\tvar gain: float = clampf(GameState.sfx_volume * vol_scale, 0.0, 1.2)
\tif gain <= 0.01:
\t\treturn
\tvar stream: AudioStreamWAV = _get_sfx_stream(sfx_name)
\tvar p: AudioStreamPlayer = _sfx_pool[_sfx_idx]
\t_sfx_idx = (_sfx_idx + 1) % _sfx_pool.size()
\tp.stream = stream
\tp.pitch_scale = clampf(pitch, 0.55, 1.8)
\tp.volume_db = linear_to_db(clampf(gain * 0.65, 0.0001, 1.0))
\tp.play()

func play_whisper(pitch_hz: float = 310.0) -> void:
\tif not GameState.whisper_enabled or _whisper_cooldown > 0.0:
\t\treturn
\tvar gain: float = clampf(GameState.whisper_volume * 0.28, 0.0, 1.0)
\tif gain <= 0.01 or _sfx_pool.is_empty():
\t\treturn
\t_whisper_cooldown = 0.055
\tvar p: AudioStreamPlayer = _sfx_pool[_sfx_idx]
\t_sfx_idx = (_sfx_idx + 1) % _sfx_pool.size()
\tp.stream = _get_sfx_stream("whisper")
\tp.pitch_scale = clampf((pitch_hz / 310.0) + _rng.randf_range(-0.04, 0.05), 0.72, 1.45)
\tp.volume_db = linear_to_db(clampf(gain, 0.0001, 1.0))
\tp.play()

func _next_accent_delay(mode: String) -> float:
\tmatch mode:
\t\t"menu_crickets": return _rng.randf_range(0.9, 1.9)
\t\t"attic_rain_lamp": return _rng.randf_range(1.4, 2.8)
\t\t"curfew_alley": return _rng.randf_range(1.8, 3.6)
\t\t"drain_printshop": return _rng.randf_range(1.1, 2.3)
\t\t"foundry_forge": return _rng.randf_range(1.2, 2.5)
\t\t"market_bazaar": return _rng.randf_range(1.3, 2.7)
\t\t"boulevard_day": return _rng.randf_range(1.6, 3.2)
\t\t"lake_march", "uprising_dawn": return _rng.randf_range(1.1, 2.1)
\t\t"rally_tension", "barricade_standoff", "palace_courtyard": return _rng.randf_range(1.4, 2.8)
\t\t"victory_lantern_night", "ba_dinh_solemn": return _rng.randf_range(1.6, 3.1)
\t\t_: return _rng.randf_range(1.7, 3.2)

func _trigger_ambience_accent() -> void:
\t_accent_timer = _next_accent_delay(_cur_amb_mode)
\t_accent_step += 1
\tif _accent_player == null or not GameState.bgm_enabled:
\t\treturn
\tvar bgm_gain: float = GameState.bgm_volume
\tif bgm_gain <= 0.01:
\t\treturn
\tvar key: String = "accent_cricket"
\tvar pitch: float = _rng.randf_range(0.94, 1.07)
\tvar rel_vol: float = 0.28
\tmatch _cur_amb_mode:
\t\t"menu_crickets":
\t\t\tkey = "accent_cricket"
\t\t\trel_vol = 0.36
\t\t"curfew_alley":
\t\t\tkey = "accent_cricket" if (_accent_step % 3 != 0) else "accent_boot"
\t\t\trel_vol = 0.22
\t\t"attic_rain_lamp":
\t\t\tkey = "accent_drip"
\t\t\trel_vol = 0.22
\t\t"drain_printshop":
\t\t\tkey = "accent_drip"
\t\t\trel_vol = 0.34
\t\t"foundry_forge":
\t\t\tkey = "accent_anvil"
\t\t\trel_vol = 0.32
\t\t"boulevard_day", "market_bazaar":
\t\t\tkey = "accent_bell" if (_accent_step % 2 == 0) else "accent_cheer"
\t\t\trel_vol = 0.24
\t\t"schoolyard_breeze":
\t\t\tkey = "accent_bell" if (_accent_step % 3 == 0) else "accent_banner"
\t\t\trel_vol = 0.20
\t\t"theater_murmur", "rally_tension", "barricade_standoff":
\t\t\tkey = "accent_boot" if (_accent_step % 2 == 0) else "accent_banner"
\t\t\trel_vol = 0.26
\t\t"uprising_dawn", "lake_march":
\t\t\tkey = "accent_boot" if (_accent_step % 2 == 0) else "accent_cheer"
\t\t\trel_vol = 0.30
\t\t"palace_courtyard", "victory_lantern_night", "ba_dinh_solemn":
\t\t\tkey = "accent_banner" if (_accent_step % 2 == 0) else "accent_cheer"
\t\t\trel_vol = 0.28
\t_accent_player.stream = _get_sfx_stream(key)
\t_accent_player.pitch_scale = pitch
\t_accent_player.volume_db = linear_to_db(clampf(bgm_gain * rel_vol, 0.0001, 1.0))
\t_accent_player.play()

func _make_wav_from_samples(samples: PackedFloat32Array, loop: bool, fade_samples: int = 0) -> AudioStreamWAV:
\tvar n: int = samples.size() - fade_samples
\tif fade_samples > 0 and n > fade_samples:
\t\tfor i in range(fade_samples):
\t\t\tvar alpha: float = float(i) / float(fade_samples)
\t\t\tsamples[i] = lerpf(samples[n + i], samples[i], alpha)
\tvar bytes := PackedByteArray()
\tbytes.resize(n * 2)
\tfor i in range(n):
\t\tvar s16: int = clampi(int(round(samples[i] * 32767.0)), -32768, 32767)
\t\tbytes.encode_s16(i * 2, s16)
\tvar wav := AudioStreamWAV.new()
\twav.format = AudioStreamWAV.FORMAT_16_BITS
\twav.mix_rate = SAMPLE_RATE
\twav.stereo = false
\tif loop:
\t\twav.loop_mode = AudioStreamWAV.LOOP_FORWARD
\t\twav.loop_begin = 0
\t\twav.loop_end = n
\telse:
\t\twav.loop_mode = AudioStreamWAV.LOOP_DISABLED
\twav.data = bytes
\treturn wav

func _get_amb_stream(mode: String) -> AudioStreamWAV:
\tif _amb_cache.has(mode):
\t\treturn _amb_cache[mode]
\tvar n: int = int(SAMPLE_RATE * 1.6)
\tvar fade: int = int(SAMPLE_RATE * 0.12)
\tvar tot: int = n + fade
\tvar buf := PackedFloat32Array()
\tbuf.resize(tot)
\tvar lp1: float = 0.0
\tvar lp2: float = 0.0
\tvar last_w: float = 0.0
\tvar seed_v: int = 97531 + mode.length() * 131
\tfor i in range(tot):
\t\tvar t: float = float(i) / float(SAMPLE_RATE)
\t\tseed_v = int((seed_v * 1103515245 + 12345) & 0x7fffffff)
\t\tvar w: float = (float(seed_v) / 1073741824.0) - 1.0
\t\tlp1 = lp1 * 0.96 + w * 0.04
\t\tlp2 = lp2 * 0.85 + w * 0.15
\t\tvar hp: float = w - last_w
\t\tlast_w = w
\t\tvar s: float = 0.0
\t\tmatch mode:
\t\t\t"menu_crickets":
\t\t\t\tvar gust: float = 0.55 + 0.45 * sin(TAU * 0.625 * t)
\t\t\t\tvar cr_win: float = 1.0 if (fmod(t, 0.8) < 0.18 and fmod(t, 0.045) < 0.025) else 0.0
\t\t\t\ts = lp1 * 0.50 * gust + sin(TAU * 3840.0 * t) * cr_win * 0.055
\t\t\t"attic_rain_lamp":
\t\t\t\tvar rain: float = (lp2 * 0.42 + hp * 0.08) * (0.75 + 0.25 * sin(TAU * 0.625 * t))
\t\t\t\tvar lamp: float = sin(TAU * 100.0 * t) * 0.04 + sin(TAU * 200.0 * t) * 0.018
\t\t\t\ts = rain + lamp
\t\t\t"curfew_alley":
\t\t\t\tvar howl: float = sin(TAU * 135.0 * t + sin(TAU * 0.625 * t) * 0.8) * 0.045
\t\t\t\ts = lp1 * 0.65 * (0.55 + 0.45 * cos(TAU * 0.625 * t)) + howl
\t\t\t"drain_printshop":
\t\t\t\tvar mech: float = sin(TAU * 75.0 * t) * 0.055 + lp1 * 0.55
\t\t\t\tvar hiss: float = hp * 0.04 * (0.5 + 0.5 * sin(TAU * 1.25 * t))
\t\t\t\ts = mech + hiss
\t\t\t"theater_murmur":
\t\t\t\tvar hum: float = sin(TAU * 165.0 * t) * 0.05 + sin(TAU * 245.0 * t) * 0.04
\t\t\t\ts = lp2 * 0.55 + hum
\t\t\t"boulevard_day":
\t\t\t\tvar air: float = lp2 * 0.60 + lp1 * 0.45
\t\t\t\ts = air * (0.8 + 0.2 * sin(TAU * 1.25 * t)) + sin(TAU * 210.0 * t) * 0.03
\t\t\t"foundry_forge":
\t\t\t\tvar roar: float = lp1 * 0.85 + sin(TAU * 65.0 * t) * 0.09 + sin(TAU * 130.0 * t) * 0.04
\t\t\t\ts = roar * 0.72
\t\t\t"market_bazaar":
\t\t\t\tvar buzz: float = lp2 * 0.72 * (0.7 + 0.3 * sin(TAU * 2.5 * t))
\t\t\t\ts = buzz + sin(TAU * 260.0 * t) * 0.04 + sin(TAU * 390.0 * t) * 0.025
\t\t\t"schoolyard_breeze":
\t\t\t\ts = lp1 * 0.48 * (0.65 + 0.35 * sin(TAU * 0.625 * t)) + lp2 * 0.22
\t\t\t"rally_tension":
\t\t\t\ts = lp1 * 0.72 + lp2 * 0.42 + sin(TAU * 110.0 * t) * 0.055 + sin(TAU * 165.0 * t) * 0.03
\t\t\t"uprising_dawn", "lake_march":
\t\t\t\tvar march_p: float = 0.65 + 0.35 * absf(sin(TAU * 1.875 * t))
\t\t\t\ts = lp2 * 0.65 + lp1 * 0.42 * march_p + sin(TAU * 185.0 * t) * 0.04
\t\t\t"barricade_standoff":
\t\t\t\ts = lp1 * 0.78 + sin(TAU * 85.0 * t) * 0.075 + hp * 0.04
\t\t\t"palace_courtyard":
\t\t\t\ts = lp1 * 0.52 + lp2 * 0.45 + sin(TAU * 220.0 * t) * 0.035 + sin(TAU * 330.0 * t) * 0.025
\t\t\t"victory_lantern_night":
\t\t\t\ts = lp2 * 0.48 + sin(TAU * 220.0 * t) * 0.045 + sin(TAU * 330.0 * t) * 0.03 + lp1 * 0.35
\t\t\t"water_lap":
\t\t\t\tvar wave: float = 0.55 + 0.45 * sin(TAU * 0.625 * t)
\t\t\t\ts = (lp1 * 1.45 + lp2 * 0.55) * wave
\t\t\t"ba_dinh_solemn":
\t\t\t\ts = lp1 * 0.44 * (0.7 + 0.3 * sin(TAU * 0.625 * t)) + sin(TAU * 195.0 * t) * 0.038 + sin(TAU * 292.5 * t) * 0.022
\t\t\t_:
\t\t\t\ts = lp1 * 0.45
\t\t# Boost quiet low-passed synthesis so ambience is clearly audible on Godot audio output
\t\tbuf[i] = clampf(s * 3.8, -0.82, 0.82)
\tvar wav: AudioStreamWAV = _make_wav_from_samples(buf, true, fade)
\t_amb_cache[mode] = wav
\treturn wav

func _get_bgm_stream(mode: String) -> AudioStreamWAV:
\tif _bgm_cache.has(mode):
\t\treturn _bgm_cache[mode]
\tvar n: int = int(SAMPLE_RATE * 2.0)
\tvar fade: int = int(SAMPLE_RATE * 0.10)
\tvar tot: int = n + fade
\tvar buf := PackedFloat32Array()
\tbuf.resize(tot)
\tfor i in range(tot):
\t\tvar t: float = float(i) / float(SAMPLE_RATE)
\t\tvar s: float = 0.0
\t\tif mode == "night":
\t\t\tvar env: float = 0.6 + 0.4 * sin(TAU * 0.5 * t)
\t\t\ts = (sin(TAU * 110.0 * t) * 0.11 + sin(TAU * 165.0 * t) * 0.06 + sin(TAU * 260.0 * t) * 0.035) * env
\t\telif mode == "tense":
\t\t\tvar pulse: float = 0.45 + 0.55 * absf(sin(TAU * 1.5 * t))
\t\t\ts = (sin(TAU * 98.0 * t) * 0.12 + sin(TAU * 147.0 * t) * 0.07 + sin(TAU * 233.0 * t) * 0.04) * pulse
\t\telse:
\t\t\tvar swell: float = 0.72 + 0.28 * sin(TAU * 0.5 * t)
\t\t\ts = (sin(TAU * 130.0 * t) * 0.10 + sin(TAU * 195.0 * t) * 0.075 + sin(TAU * 260.0 * t) * 0.06 + sin(TAU * 325.0 * t) * 0.045) * swell
\t\tbuf[i] = clampf(s, -0.8, 0.8)
\tvar wav: AudioStreamWAV = _make_wav_from_samples(buf, true, fade)
\t_bgm_cache[mode] = wav
\treturn wav

func _get_sfx_stream(sfx_name: String) -> AudioStreamWAV:
\tif _sfx_cache.has(sfx_name):
\t\treturn _sfx_cache[sfx_name]
\tvar dur: float = 0.14
\tmatch sfx_name:
\t\t"step_walk", "step_sprint", "step_sneak", "step_guard": dur = 0.085
\t\t"step_puddle": dur = 0.17
\t\t"step_gravel": dur = 0.13
\t\t"step_plank": dur = 0.15
\t\t"silent_on", "silent_off", "breath_in", "breath_out", "shadow_in", "shadow_out": dur = 0.18
\t\t"detect_tick", "ui_click", "tab_switch", "whisper": dur = 0.075
\t\t"alert", "door_open", "save_chime", "stamp_success", "pulley": dur = 0.28
\t\t"door_locked", "knock_heavy", "knock_light", "paste_brush", "paper": dur = 0.14
\t\t"item_pickup", "modal_open", "modal_close", "heartbeat": dur = 0.22
\t\t"accent_cricket", "accent_drip", "accent_bell": dur = 0.24
\t\t"accent_anvil", "accent_banner", "accent_boot", "accent_cheer": dur = 0.30
\tvar n: int = int(SAMPLE_RATE * dur)
\tvar buf := PackedFloat32Array()
\tbuf.resize(n)
\tvar seed_v: int = 31337 + sfx_name.length() * 79
\tvar lp: float = 0.0
\tvar last_w: float = 0.0
\tfor i in range(n):
\t\tvar prog: float = float(i) / float(maxi(1, n - 1))
\t\tvar t: float = float(i) / float(SAMPLE_RATE)
\t\tvar env: float = pow(maxf(0.0, 1.0 - prog), 1.65)
\t\tseed_v = int((seed_v * 1103515245 + 12345) & 0x7fffffff)
\t\tvar w: float = (float(seed_v) / 1073741824.0) - 1.0
\t\tlp = lp * 0.80 + w * 0.20
\t\tvar hp: float = w - last_w
\t\tlast_w = w
\t\tvar s: float = 0.0
\t\tmatch sfx_name:
\t\t\t"step_walk":
\t\t\t\ts = (lp * 0.55 + sin(TAU * (135.0 - prog * 65.0) * t) * 0.32) * env
\t\t\t"step_sprint":
\t\t\t\ts = (lp * 0.72 + sin(TAU * (170.0 - prog * 95.0) * t) * 0.44) * env
\t\t\t"step_sneak":
\t\t\t\ts = (hp * 0.25 + lp * 0.28) * env * 0.55
\t\t\t"step_guard":
\t\t\t\ts = (lp * 0.62 + sin(TAU * (110.0 - prog * 55.0) * t) * 0.48) * env
\t\t\t"step_npc":
\t\t\t\ts = (lp * 0.38 + sin(TAU * (118.0 - prog * 52.0) * t) * 0.28) * env * 0.72
\t\t\t"distract_clatter":
\t\t\t\ts = (sin(TAU * (520.0 - prog * 240.0) * t) * 0.46 + hp * 0.42) * env
\t\t\t"step_puddle":
\t\t\t\ts = (hp * 0.42 + sin(TAU * (380.0 + prog * 340.0) * t) * 0.22) * env
\t\t\t"step_gravel":
\t\t\t\ts = (hp * 0.52 + lp * 0.35) * env * (0.7 + 0.3 * sin(prog * 28.0))
\t\t\t"step_plank":
\t\t\t\ts = (sin(TAU * (190.0 - prog * 45.0) * t) * 0.40 + sin(TAU * 340.0 * t) * 0.16 + lp * 0.25) * env
\t\t\t"silent_on":
\t\t\t\ts = (lp * 0.35 + sin(TAU * (520.0 - prog * 260.0) * t) * 0.28) * env
\t\t\t"silent_off":
\t\t\t\ts = (lp * 0.30 + sin(TAU * (280.0 + prog * 240.0) * t) * 0.26) * env
\t\t\t"breath_in":
\t\t\t\ts = lp * 0.48 * sin(prog * PI)
\t\t\t"breath_out":
\t\t\t\ts = (lp * 0.42 + hp * 0.12) * env
\t\t\t"shadow_in":
\t\t\t\ts = (lp * 0.45 + sin(TAU * (240.0 - prog * 120.0) * t) * 0.24) * env
\t\t\t"shadow_out":
\t\t\t\ts = (lp * 0.38 + sin(TAU * (150.0 + prog * 150.0) * t) * 0.24) * env
\t\t\t"detect_tick":
\t\t\t\ts = sin(TAU * 660.0 * t) * 0.38 * env
\t\t\t"alert":
\t\t\t\ts = (sin(TAU * (620.0 + sin(prog * 24.0) * 140.0) * t) * 0.42 + sin(TAU * 310.0 * t) * 0.2) * env
\t\t\t"door_open":
\t\t\t\ts = (sin(TAU * (185.0 + prog * 110.0) * t) * 0.32 + lp * 0.34) * env
\t\t\t"door_locked":
\t\t\t\ts = (sin(TAU * 95.0 * t) * 0.42 + lp * 0.35) * (env if prog < 0.45 else env * 0.6)
\t\t\t"save_chime":
\t\t\t\tvar chime_f: float = 523.25 if prog < 0.45 else 784.0
\t\t\t\ts = (sin(TAU * chime_f * t) * 0.34 + sin(TAU * chime_f * 1.5 * t) * 0.12) * env
\t\t\t"item_pickup":
\t\t\t\tvar p_f: float = 440.0 if prog < 0.42 else 659.25
\t\t\t\ts = sin(TAU * p_f * t) * 0.36 * env
\t\t\t"paste_brush":
\t\t\t\ts = (hp * 0.35 + lp * 0.40) * sin(prog * PI)
\t\t\t"pulley":
\t\t\t\ts = (sin(TAU * (145.0 + prog * 70.0) * t) * 0.30 + lp * 0.26) * env
\t\t\t"knock_heavy":
\t\t\t\ts = (sin(TAU * (150.0 - prog * 75.0) * t) * 0.50 + lp * 0.35) * env
\t\t\t"knock_light":
\t\t\t\ts = (sin(TAU * (290.0 - prog * 95.0) * t) * 0.40 + lp * 0.22) * env
\t\t\t"heartbeat":
\t\t\t\tvar b_e: float = env if prog < 0.42 else (pow(maxf(0.0, 1.0 - (prog - 0.48) * 1.9), 1.8) if prog > 0.48 else 0.05)
\t\t\t\ts = sin(TAU * (78.0 - prog * 22.0) * t) * 0.55 * b_e
\t\t\t"stamp_success":
\t\t\t\tvar chord_f: float = 392.0 if prog < 0.3 else (523.25 if prog < 0.6 else 659.25)
\t\t\t\ts = (sin(TAU * chord_f * t) * 0.34 + sin(TAU * chord_f * 2.0 * t) * 0.12) * env
\t\t\t"paper":
\t\t\t\ts = (hp * 0.42 + lp * 0.25) * env
\t\t\t"tab_switch":
\t\t\t\ts = (sin(TAU * 480.0 * t) * 0.28 + hp * 0.16) * env
\t\t\t"modal_open":
\t\t\t\ts = sin(TAU * (310.0 + prog * 190.0) * t) * 0.28 * env
\t\t\t"modal_close":
\t\t\t\ts = sin(TAU * (460.0 - prog * 200.0) * t) * 0.28 * env
\t\t\t"ui_click":
\t\t\t\ts = (sin(TAU * 720.0 * t) * 0.30 + hp * 0.12) * pow(maxf(0.0, 1.0 - prog), 2.4)
\t\t\t"whisper":
\t\t\t\ts = (sin(TAU * 310.0 * t) * 0.28 + hp * 0.10) * pow(maxf(0.0, 1.0 - prog), 2.0)
\t\t\t"accent_cricket":
\t\t\t\tvar gate: float = 1.0 if fmod(t, 0.048) < 0.028 else 0.0
\t\t\t\ts = sin(TAU * 4150.0 * t) * gate * 0.26 * sin(prog * PI)
\t\t\t"accent_drip":
\t\t\t\ts = sin(TAU * (780.0 + prog * 480.0) * t) * 0.32 * env
\t\t\t"accent_bell":
\t\t\t\ts = (sin(TAU * 1180.0 * t) * 0.28 + sin(TAU * 2360.0 * t) * 0.14) * env
\t\t\t"accent_anvil":
\t\t\t\ts = (sin(TAU * 540.0 * t) * 0.25 + sin(TAU * 1080.0 * t) * 0.18 + sin(TAU * 1620.0 * t) * 0.12) * env
\t\t\t"accent_banner":
\t\t\t\ts = (lp * 0.55 + hp * 0.20) * sin(prog * PI) * (0.65 + 0.35 * sin(prog * 18.0))
\t\t\t"accent_boot":
\t\t\t\tvar b_step: float = 1.0 if (prog < 0.35 or (prog > 0.52 and prog < 0.88)) else 0.1
\t\t\t\ts = (lp * 0.55 + sin(TAU * 115.0 * t) * 0.35) * b_step * env
\t\t\t"accent_cheer":
\t\t\t\ts = (lp * 0.45 + sin(TAU * 360.0 * t) * 0.12 + sin(TAU * 520.0 * t) * 0.08) * sin(prog * PI)
\t\t\t_:
\t\t\t\ts = sin(TAU * 440.0 * t) * 0.25 * env
\t\tbuf[i] = clampf(s, -0.88, 0.88)
\tvar wav: AudioStreamWAV = _make_wav_from_samples(buf, false, 0)
\t_sfx_cache[sfx_name] = wav
\treturn wav
`;
}

export function buildTitleDioramaGd(): string {
  return `extends Control

var time_sec: float = 0.0
var dust_motes: Array = []
var intro_mode: String = "none"
var intro_elapsed: float = 0.0

func _ready() -> void:
\tmouse_filter = Control.MOUSE_FILTER_IGNORE
\tset_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\tvar rng := RandomNumberGenerator.new()
\trng.seed = 19450902
\tfor i in range(42):
\t\tdust_motes.append({
\t\t\t"x": rng.randf_range(0.0, 440.0),
\t\t\t"y": rng.randf_range(0.0, 480.0),
\t\t\t"s": rng.randf_range(1.0, 2.8),
\t\t\t"v": rng.randf_range(4.0, 14.0),
\t\t})

func start_window_zoom() -> void:
\tintro_mode = "zooming_window"
\tintro_elapsed = 0.0
\tqueue_redraw()

func set_blackout() -> void:
\tintro_mode = "blackout"
\tintro_elapsed = 0.0
\tqueue_redraw()

func reset_intro() -> void:
\tintro_mode = "none"
\tintro_elapsed = 0.0
\tqueue_redraw()

func _process(delta: float) -> void:
\tif not visible:
\t\treturn
\ttime_sec += delta
\tif intro_mode != "none":
\t\tintro_elapsed += delta
\tqueue_redraw()

func _draw_radial_glow(center: Vector2, radius: float, inner_col: Color, mid_col: Color, outer_col: Color, rings: int = 16) -> void:
\tfor i in range(rings, 0, -1):
\t\tvar t: float = float(i) / float(rings)
\t\tvar col: Color
\t\tif t < 0.5:
\t\t\tcol = inner_col.lerp(mid_col, t * 2.0)
\t\telse:
\t\t\tcol = mid_col.lerp(outer_col, (t - 0.5) * 2.0)
\t\tdraw_circle(center, radius * t, col)

func _draw() -> void:
\tvar w: float = size.x
\tvar h: float = size.y
\tif w < 10.0 or h < 10.0:
\t\treturn

\t# Pure ink backdrop (#0B0A09)
\tdraw_rect(Rect2(0, 0, w, h), Color(0.043, 0.039, 0.035, 1.0), true)

\tif intro_mode == "blackout":
\t\tdraw_rect(Rect2(0, 0, w, h), Color(0.0, 0.0, 0.0, 1.0), true)
\t\tvar bf: Font = ThemeDB.fallback_font
\t\tdraw_string(bf, Vector2(0.0, h * 0.47), "ĐÊM CUỐI THÁNG 7 · 1945", HORIZONTAL_ALIGNMENT_CENTER, w, 12, Color(0.831, 0.608, 0.259, 0.92))
\t\tdraw_string(bf, Vector2(0.0, h * 0.53), "Gác trọ Phố Hàng Phèn", HORIZONTAL_ALIGNMENT_CENTER, w, 26, Color(0.918, 0.886, 0.816, 0.96))
\t\treturn

\t# Window frame anchored on the right side (matching CanvasStage drawTitleDiorama)
\tvar win_w: float = minf(440.0, w * 0.44)
\tvar win_h: float = minf(480.0, h * 0.66)
\tvar win_x: float = w * 0.72 - win_w * 0.5
\tvar win_y: float = h * 0.5 - win_h * 0.5
\tvar win_rect := Rect2(win_x, win_y, win_w, win_h)
\tvar zoom_prog: float = 0.0
\tif intro_mode == "zooming_window":
\t\tzoom_prog = clampf(intro_elapsed / 2.0, 0.0, 1.0)
\t\tvar sc: float = 1.0 + pow(zoom_prog, 1.9) * 4.2
\t\tvar fx: float = win_x + win_w * 0.5
\t\tvar fy: float = win_y + win_h * 0.5
\t\tdraw_set_transform(Vector2(w * 0.5 - fx * sc, h * 0.5 - fy * sc), 0.0, Vector2(sc, sc))

\t# Base night sky inside window
\tdraw_rect(win_rect, Color(0.043, 0.039, 0.035, 1.0), true)
\t# Soft radial sky gradient (#2B2823 -> #171512 -> #0B0A09)
\tvar sky_center := Vector2(win_x + win_w * 0.5, win_y + win_h * 0.35)
\tfor i in range(14, 0, -1):
\t\tvar t: float = float(i) / 14.0
\t\tvar r: float = win_w * 0.68 * t
\t\tvar sc: Color = Color(0.169, 0.157, 0.137, 0.16).lerp(Color(0.043, 0.039, 0.035, 0.0), t)
\t\tdraw_circle(sky_center, r, sc)

\t# Hanoi old rooftop silhouette
\tvar roofs := PackedVector2Array([
\t\tVector2(win_x, win_y + win_h),
\t\tVector2(win_x, win_y + win_h * 0.62),
\t\tVector2(win_x + win_w * 0.22, win_y + win_h * 0.50),
\t\tVector2(win_x + win_w * 0.42, win_y + win_h * 0.64),
\t\tVector2(win_x + win_w * 0.66, win_y + win_h * 0.46),
\t\tVector2(win_x + win_w * 0.88, win_y + win_h * 0.58),
\t\tVector2(win_x + win_w, win_y + win_h * 0.52),
\t\tVector2(win_x + win_w, win_y + win_h),
\t])
\tdraw_colored_polygon(roofs, Color(0.059, 0.051, 0.043, 1.0))

\t# Sweeping searchlight beam clipped to window rect
\tvar sweep_angle: float = sin(time_sec * 0.45) * 0.35 - 1.25
\tvar origin := Vector2(win_x + win_w * 0.15, win_y + win_h * 0.85)
\tvar beam_a := origin + Vector2(cos(sweep_angle - 0.12), sin(sweep_angle - 0.12)) * 520.0
\tvar beam_b := origin + Vector2(cos(sweep_angle + 0.12), sin(sweep_angle + 0.12)) * 520.0
\tvar beam_pts := PackedVector2Array([origin, beam_a, beam_b])
\tvar clipped: Array = Geometry2D.intersect_polygons(beam_pts, PackedVector2Array([
\t\tVector2(win_x, win_y),
\t\tVector2(win_x + win_w, win_y),
\t\tVector2(win_x + win_w, win_y + win_h),
\t\tVector2(win_x, win_y + win_h),
\t]))
\tfor poly_v in clipped:
\t\tif poly_v is PackedVector2Array and poly_v.size() >= 3:
\t\t\tdraw_colored_polygon(poly_v, Color(0.918, 0.886, 0.816, 0.065))

\t# 42 drifting dust motes inside window
\tfor d_raw in dust_motes:
\t\tvar d: Dictionary = d_raw
\t\tvar px: float = win_x + fposmod(float(d["x"]) + time_sec * float(d["v"]), win_w)
\t\tvar py: float = win_y + fposmod(float(d["y"]) + sin(time_sec + float(d["x"])) * 14.0, win_h)
\t\tvar ds: float = float(d["s"])
\t\tdraw_rect(Rect2(px, py, ds, ds), Color(0.918, 0.886, 0.816, 0.22), true)

\t# Dark outer mask around window so light never bleeds beyond frame
\tvar mask_col := Color(0.043, 0.039, 0.035, 1.0)
\tdraw_rect(Rect2(0, 0, w, maxf(0.0, win_y)), mask_col, true)
\tdraw_rect(Rect2(0, win_y + win_h, w, maxf(0.0, h - win_y - win_h)), mask_col, true)
\tdraw_rect(Rect2(0, win_y, maxf(0.0, win_x), win_h), mask_col, true)
\tdraw_rect(Rect2(win_x + win_w, win_y, maxf(0.0, w - win_x - win_w), win_h), mask_col, true)

\t# Wooden window frame & bars
\tvar frame_col := Color(0.106, 0.090, 0.075, 1.0)
\tdraw_rect(win_rect, frame_col, false, 8.0)
\tfor i in range(1, 4):
\t\tvar lx: float = win_x + (win_w * float(i)) / 4.0
\t\tdraw_line(Vector2(lx, win_y), Vector2(lx, win_y + win_h), frame_col, 4.0)
\tdraw_line(Vector2(win_x, win_y + win_h * 0.45), Vector2(win_x + win_w, win_y + win_h * 0.45), frame_col, 4.0)

\t# Flickering oil lamp glow & silhouette inside bottom-right of window
\tvar flicker: float = 0.85 + sin(time_sec * 7.5) * 0.1 + cos(time_sec * 13.0) * 0.05
\tvar lamp_x: float = win_x + win_w * 0.78
\tvar lamp_y: float = win_y + win_h - 28.0
\t_draw_radial_glow(
\t\tVector2(lamp_x, lamp_y - 14.0),
\t\t115.0 * flicker,
\t\tColor(0.831, 0.608, 0.259, 0.18),
\t\tColor(0.722, 0.145, 0.118, 0.05),
\t\tColor(0.0, 0.0, 0.0, 0.0),
\t\t14
\t)
\tdraw_rect(Rect2(lamp_x - 10.0, lamp_y, 20.0, 14.0), Color(0.200, 0.161, 0.122, 1.0), true)
\tdraw_circle(Vector2(lamp_x, lamp_y - 12.0), 4.8 * flicker, Color(0.831, 0.608, 0.259, 1.0))
\tdraw_circle(Vector2(lamp_x, lamp_y - 13.0), 2.3 * flicker, Color(0.965, 0.855, 0.450, 1.0))

\t# Minh silhouette gazing through the window + tiny crimson armband
\tvar sil_x: float = win_x + win_w * 0.28
\tvar sil_y: float = win_y + win_h
\tvar sil_col := Color(0.035, 0.031, 0.027, 1.0)
\tdraw_set_transform(Vector2(sil_x, sil_y - 118.0), 0.0, Vector2(1.0, 1.18))
\tdraw_circle(Vector2.ZERO, 22.0, sil_col)
\tdraw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
\tvar torso := PackedVector2Array([
\t\tVector2(sil_x - 42.0, sil_y),
\t\tVector2(sil_x - 35.0, sil_y - 72.0),
\t\tVector2(sil_x - 10.0, sil_y - 94.0),
\t\tVector2(sil_x + 16.0, sil_y - 92.0),
\t\tVector2(sil_x + 36.0, sil_y - 68.0),
\t\tVector2(sil_x + 34.0, sil_y),
\t])
\tdraw_colored_polygon(torso, sil_col)
\tdraw_rect(Rect2(sil_x + 14.0, sil_y - 64.0, 12.0, 6.0), Color(0.722, 0.145, 0.118, 1.0), true)

\t# Subtle outer hairline frame around window
\tdraw_rect(win_rect.grow(1.0), Color(0.918, 0.886, 0.816, 0.08), false, 1.0)
\tdraw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
\tif intro_mode == "zooming_window" and zoom_prog > 0.6:
\t\tvar fade_a: float = clampf((zoom_prog - 0.6) / 0.4, 0.0, 1.0)
\t\tdraw_rect(Rect2(0, 0, w, h), Color(0.0, 0.0, 0.0, fade_a), true)
`;
}

export function buildRouteMapUiGd(): string {
  return `extends CanvasLayer

signal closed
signal room_selected(room_id: String)

const UiTheme = preload("res://scripts/ui_theme.gd")

const ROUTE_NODES: Array = [
\t{"id": "ch1_gac_tro", "label": "Gác trọ", "chapter": 1, "x": 115.0, "y": 78.0},
\t{"id": "ch1_pho_dem", "label": "Phố cũ về đêm", "chapter": 1, "x": 370.0, "y": 78.0},
\t{"id": "ch1_ngo_cho", "label": "Ngõ chợ · Hiệu in", "chapter": 1, "x": 640.0, "y": 78.0},
\t{"id": "ch2_rap_hat", "label": "Rạp hát 15/8", "chapter": 2, "x": 115.0, "y": 192.0},
\t{"id": "ch2_pho_noi_thanh", "label": "Phố nội thành 16/8", "chapter": 2, "x": 370.0, "y": 192.0},
\t{"id": "ch2_xuong_may", "label": "Xưởng máy", "chapter": 2, "x": 220.0, "y": 250.0},
\t{"id": "ch2_cho_hom", "label": "Chợ Hôm", "chapter": 2, "x": 370.0, "y": 250.0},
\t{"id": "ch2_truong_hoc", "label": "Trường học", "chapter": 2, "x": 520.0, "y": 250.0},
\t{"id": "ch2_nha_hat_lon", "label": "Nhà hát 17/8", "chapter": 2, "x": 660.0, "y": 192.0},
\t{"id": "ch3_xuat_quan", "label": "Nhà hát 19/8", "chapter": 3, "x": 76.0, "y": 364.0},
\t{"id": "ch3_trang_tien", "label": "Tràng Tiền", "chapter": 3, "x": 196.0, "y": 364.0},
\t{"id": "ch3_bao_an_binh", "label": "Bảo an binh", "chapter": 3, "x": 324.0, "y": 364.0},
\t{"id": "ch3_phu_kham_sai", "label": "Phủ Khâm sai", "chapter": 3, "x": 456.0, "y": 364.0},
\t{"id": "ch3_dem_19_8", "label": "Đêm 19/8", "chapter": 3, "x": 582.0, "y": 364.0},
\t{"id": "ch3_ba_dinh", "label": "Ba Đình 2/9", "chapter": 3, "x": 754.0, "y": 364.0},
]

const ROUTE_EDGES: Array = [
\t{"from": "ch1_gac_tro", "to": "ch1_pho_dem", "dashed": false},
\t{"from": "ch1_pho_dem", "to": "ch1_ngo_cho", "dashed": false},
\t{"from": "ch1_ngo_cho", "to": "ch2_rap_hat", "dashed": true, "badge": "15/8", "pts": [[640,78],[640,120],[115,120],[115,192]], "bx": 378, "by": 120},
\t{"from": "ch2_rap_hat", "to": "ch2_pho_noi_thanh", "dashed": false},
\t{"from": "ch2_pho_noi_thanh", "to": "ch2_xuong_may", "dashed": true},
\t{"from": "ch2_pho_noi_thanh", "to": "ch2_cho_hom", "dashed": true},
\t{"from": "ch2_pho_noi_thanh", "to": "ch2_truong_hoc", "dashed": true},
\t{"from": "ch2_pho_noi_thanh", "to": "ch2_nha_hat_lon", "dashed": false},
\t{"from": "ch2_nha_hat_lon", "to": "ch3_xuat_quan", "dashed": true, "badge": "19/8", "pts": [[660,192],[760,192],[760,288],[76,288],[76,364]], "bx": 418, "by": 288},
\t{"from": "ch3_xuat_quan", "to": "ch3_trang_tien", "dashed": false},
\t{"from": "ch3_trang_tien", "to": "ch3_bao_an_binh", "dashed": false},
\t{"from": "ch3_bao_an_binh", "to": "ch3_phu_kham_sai", "dashed": false},
\t{"from": "ch3_phu_kham_sai", "to": "ch3_dem_19_8", "dashed": false},
\t{"from": "ch3_dem_19_8", "to": "ch3_ba_dinh", "dashed": true, "badge": "2/9", "bx": 668, "by": 364},
]

var is_open: bool = false
var mode: String = "view"
var from_room_id: String = "ch1_gac_tro"
var to_room_id: String = "ch1_gac_tro"
var date_title_text: String = ""
var heading_text: String = ""
var quote_text: String = ""
var anim_elapsed: float = 0.0
var auto_close_time: float = 2.1
var progress: float = 1.0

var backdrop: ColorRect
var kicker_label: Label
var title_label: Label
var action_btn: Button
var graph_canvas: Control
var quote_label: Label
var footer_hint: Label

func _ready() -> void:
\tlayer = 45
\t_build_ui()
\tvisible = false

func _build_ui() -> void:
\tbackdrop = ColorRect.new()
\tbackdrop.color = Color(0.043, 0.039, 0.035, 0.93)
\tbackdrop.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\tbackdrop.gui_input.connect(_on_backdrop_input)
\tadd_child(backdrop)

\tvar center := CenterContainer.new()
\tcenter.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\tcenter.mouse_filter = Control.MOUSE_FILTER_IGNORE
\tadd_child(center)

\tvar panel := PanelContainer.new()
\tpanel.custom_minimum_size = Vector2(900, 0)
\tpanel.add_theme_stylebox_override("panel", UiTheme.make_style(Color(0.071, 0.063, 0.055, 0.98), Color(0.831, 0.608, 0.259, 0.65), 1, 24, 20, 2))
\tcenter.add_child(panel)

\tvar v := VBoxContainer.new()
\tv.add_theme_constant_override("separation", 12)
\tpanel.add_child(v)

\t# Header
\tvar hdr := HBoxContainer.new()
\thdr.add_theme_constant_override("separation", 12)
\tv.add_child(hdr)

\tvar title_v := VBoxContainer.new()
\ttitle_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\ttitle_v.add_theme_constant_override("separation", 2)
\thdr.add_child(title_v)

\tkicker_label = Label.new()
\tkicker_label.add_theme_font_size_override("font_size", 11)
\tkicker_label.add_theme_color_override("font_color", UiTheme.COL_GOLD)
\ttitle_v.add_child(kicker_label)

\ttitle_label = Label.new()
\ttitle_label.add_theme_font_size_override("font_size", 22)
\ttitle_label.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\ttitle_v.add_child(title_label)

\taction_btn = Button.new()
\taction_btn.focus_mode = Control.FOCUS_NONE
\taction_btn.text = "Đóng [Esc]"
\tUiTheme.style_button(action_btn, "primary", 12)
\taction_btn.pressed.connect(close_map)
\thdr.add_child(action_btn)

\t# Graph frame
\tvar g_frame := PanelContainer.new()
\tg_frame.add_theme_stylebox_override("panel", UiTheme.make_style(Color(0.071, 0.063, 0.051, 1.0), Color(0.918, 0.886, 0.816, 0.22), 1, 10, 10, 2))
\tv.add_child(g_frame)

\tgraph_canvas = Control.new()
\tgraph_canvas.custom_minimum_size = Vector2(840, 406)
\tgraph_canvas.mouse_filter = Control.MOUSE_FILTER_STOP
\tgraph_canvas.draw.connect(_draw_graph)
\tgraph_canvas.gui_input.connect(_on_graph_gui_input)
\tg_frame.add_child(graph_canvas)

\tquote_label = Label.new()
\tquote_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
\tquote_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tquote_label.add_theme_font_size_override("font_size", 13)
\tquote_label.add_theme_color_override("font_color", Color(0.918, 0.886, 0.816, 0.86))
\tquote_label.visible = false
\tv.add_child(quote_label)

\tfooter_hint = Label.new()
\tfooter_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
\tfooter_hint.add_theme_font_size_override("font_size", 11)
\tfooter_hint.add_theme_color_override("font_color", UiTheme.COL_MUTED)
\tv.add_child(footer_hint)

func _on_backdrop_input(event: InputEvent) -> void:
\tif mode == "transition" and event is InputEventMouseButton and event.pressed:
\t\tclose_map()

func _on_graph_gui_input(event: InputEvent) -> void:
\tif mode != "view" or not GameState.free_roam_mode:
\t\treturn
\tif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
\t\tvar mp: Vector2 = event.position
\t\tfor n_raw in ROUTE_NODES:
\t\t\tvar n: Dictionary = n_raw
\t\t\tvar nx: float = float(n["x"])
\t\t\tvar ny: float = float(n["y"])
\t\t\tif Rect2(nx - 50.0, ny - 20.0, 100.0, 48.0).has_point(mp):
\t\t\t\tSoundEngine.play_sfx("ui_click")
\t\t\t\troom_selected.emit(str(n["id"]))
\t\t\t\treturn

func _get_node_def(rid: String) -> Dictionary:
\tfor n_raw in ROUTE_NODES:
\t\tvar n: Dictionary = n_raw
\t\tif str(n["id"]) == rid:
\t\t\treturn n
\treturn ROUTE_NODES[0]

func _is_hub_done(rid: String) -> bool:
\tif rid == "ch2_xuong_may": return GameState.has_flag("persuadedFactory")
\tif rid == "ch2_cho_hom": return GameState.has_flag("persuadedMarket")
\tif rid == "ch2_truong_hoc": return GameState.has_flag("persuadedSchool")
\treturn false

func open_view() -> void:
\topen_map("view", GameState.room_id, GameState.room_id, "", "", "")

func open_transition(from_id: String, to_id: String, interlude: Dictionary = {}) -> void:
\topen_map(
\t\t"transition",
\t\tfrom_id,
\t\tto_id,
\t\tstr(interlude.get("dateTitle", "")),
\t\tstr(interlude.get("heading", "")),
\t\tstr(interlude.get("quote", ""))
\t)

func open_map(p_mode: String, p_from: String, p_to: String, p_date: String, p_heading: String, p_quote: String) -> void:
\tmode = p_mode
\tfrom_room_id = p_from
\tto_room_id = p_to
\tdate_title_text = p_date
\theading_text = p_heading
\tquote_text = p_quote
\tanim_elapsed = 0.0
\tprogress = 0.0 if mode == "transition" else 1.0
\tauto_close_time = 3.1 if date_title_text != "" else 2.1

\tvar from_n: Dictionary = _get_node_def(from_room_id)
\tvar to_n: Dictionary = _get_node_def(to_room_id)
\tkicker_label.text = date_title_text if date_title_text != "" else "SƠ ĐỒ LỘ TRÌNH · HÀ NỘI MÙA THU 1945"
\tif heading_text != "":
\t\ttitle_label.text = heading_text
\telif mode == "transition":
\t\ttitle_label.text = "%s → %s" % [str(from_n["label"]), str(to_n["label"])]
\telse:
\t\ttitle_label.text = "Vị trí hiện tại: %s" % str(to_n["label"])
\taction_btn.text = "Tiếp tục [Space]" if mode == "transition" else "Đóng [Esc]"
\tquote_label.text = quote_text
\tquote_label.visible = quote_text != ""
\tif mode == "view" and GameState.free_roam_mode:
\t\tfooter_hint.text = "Chế độ Dạo Phố Tự Do: Nhấn trực tiếp vào bất kỳ địa điểm nào trong 15 điểm trên bản đồ để ghé thăm ngay!"
\telse:
\t\tfooter_hint.text = "Chú thích: ● Chấm vàng = vị trí của %s · Đường liền = tiến trình chính · Nét đứt = nhánh rẽ / chuyển ngày · Nhấn Space/Click để đóng" % GameState.player_name

\tis_open = true
\tvisible = true
\tgraph_canvas.queue_redraw()
\tSoundEngine.play_sfx("paper")

func close_map() -> void:
\tif not is_open:
\t\treturn
\tSoundEngine.play_sfx("ui_click")
\tis_open = false
\tvisible = false
\tclosed.emit()

func _process(delta: float) -> void:
\tif not is_open or mode != "transition":
\t\treturn
\tanim_elapsed += delta
\tvar t: float = clampf(anim_elapsed / 0.95, 0.0, 1.0)
\t# easeInOutCubic
\tif t < 0.5:
\t\tprogress = 4.0 * t * t * t
\telse:
\t\tprogress = 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0
\tgraph_canvas.queue_redraw()
\tif anim_elapsed >= auto_close_time:
\t\tclose_map()

func _input(event: InputEvent) -> void:
\tif not is_open:
\t\treturn
\tif event is InputEventKey and event.pressed and not event.echo:
\t\tvar code: Key = event.physical_keycode
\t\tif code == KEY_SPACE or code == KEY_ENTER or code == KEY_Z or code == KEY_ESCAPE or code == KEY_M:
\t\t\tget_viewport().set_input_as_handled()
\t\t\tclose_map()

func _draw_edge_polyline(pts: Array, col: Color, width: float, dashed: bool) -> void:
\tfor i in range(pts.size() - 1):
\t\tvar a_arr: Array = pts[i]
\t\tvar b_arr: Array = pts[i + 1]
\t\tvar a := Vector2(float(a_arr[0]), float(a_arr[1]))
\t\tvar b := Vector2(float(b_arr[0]), float(b_arr[1]))
\t\tif dashed:
\t\t\tgraph_canvas.draw_dashed_line(a, b, col, width, 5.0)
\t\telse:
\t\t\tgraph_canvas.draw_line(a, b, col, width, true)

func _draw_graph() -> void:
\tvar font: Font = ThemeDB.fallback_font
\tvar col_dim_edge := Color(0.831, 0.608, 0.259, 0.36)
\tvar col_active_edge := Color(0.910, 0.773, 0.278, 1.0)
\tvar col_div := Color(0.918, 0.886, 0.816, 0.08)

\t# 1. Edges
\tfor e_raw in ROUTE_EDGES:
\t\tvar edge: Dictionary = e_raw
\t\tvar f_id: String = str(edge["from"])
\t\tvar t_id: String = str(edge["to"])
\t\tvar a_n: Dictionary = _get_node_def(f_id)
\t\tvar b_n: Dictionary = _get_node_def(t_id)
\t\tvar is_act: bool = (f_id == from_room_id and t_id == to_room_id) or (t_id == from_room_id and f_id == to_room_id)
\t\tvar col: Color = col_active_edge if is_act else col_dim_edge
\t\tvar lw: float = 3.0 if is_act else 1.8
\t\tvar dashed: bool = bool(edge.get("dashed", false))
\t\tif edge.has("pts"):
\t\t\t_draw_edge_polyline(edge["pts"], col, lw, dashed)
\t\telse:
\t\t\t_draw_edge_polyline([[a_n["x"], a_n["y"]], [b_n["x"], b_n["y"]]], col, lw, dashed)

\t\tif edge.has("badge"):
\t\t\tvar mx: float = float(edge.get("bx", (float(a_n["x"]) + float(b_n["x"])) * 0.5))
\t\t\tvar my: float = float(edge.get("by", (float(a_n["y"]) + float(b_n["y"])) * 0.5))
\t\t\tgraph_canvas.draw_rect(Rect2(mx - 19, my - 9, 38, 18), Color(0.118, 0.102, 0.078, 1.0), true)
\t\t\tgraph_canvas.draw_rect(Rect2(mx - 19, my - 9, 38, 18), UiTheme.COL_GOLD, false, 1.0)
\t\t\tgraph_canvas.draw_string(font, Vector2(mx - 19, my + 4), str(edge["badge"]), HORIZONTAL_ALIGNMENT_CENTER, 38.0, 9, UiTheme.COL_GOLD_LIGHT)

\t# 2. Chapter row dividers & labels
\tgraph_canvas.draw_dashed_line(Vector2(16, 120), Vector2(824, 120), col_div, 1.0, 4.0)
\tgraph_canvas.draw_dashed_line(Vector2(16, 288), Vector2(824, 288), col_div, 1.0, 4.0)
\tgraph_canvas.draw_string(font, Vector2(18, 22), "CHƯƠNG 1 · ĐÊM CUỐI THÁNG 7/1945", HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color(0.620, 0.576, 0.510, 0.9))
\tgraph_canvas.draw_string(font, Vector2(18, 146), "CHƯƠNG 2 · 15/8 – 17/8/1945 (3 GIỚI TỰ DO THỨ TỰ)", HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color(0.620, 0.576, 0.510, 0.9))
\tgraph_canvas.draw_string(font, Vector2(18, 314), "CHƯƠNG 3 · 19/8 – 2/9/1945 (TỔNG KHỞI NGHĨA & TUYÊN NGÔN)", HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color(0.620, 0.576, 0.510, 0.9))

\t# 3. Nodes
\tfor n_raw in ROUTE_NODES:
\t\tvar n: Dictionary = n_raw
\t\tvar nid: String = str(n["id"])
\t\tvar nx: float = float(n["x"])
\t\tvar ny: float = float(n["y"])
\t\tvar is_cur: bool = (nid == to_room_id)
\t\tvar is_vis: bool = GameState.free_roam_mode or GameState.visited_rooms.has(nid) or is_cur or nid == from_room_id
\t\tvar hub_done: bool = _is_hub_done(nid)

\t\tvar node_r: float = 11.0 if is_cur else 8.0
\t\tvar fill_col: Color = Color(0.118, 0.102, 0.078, 1.0)
\t\tvar border_col: Color = Color(0.620, 0.576, 0.510, 0.45)
\t\tif is_cur:
\t\t\tfill_col = UiTheme.COL_CRIMSON
\t\t\tborder_col = UiTheme.COL_GOLD_LIGHT
\t\telif hub_done:
\t\t\tfill_col = Color(0.114, 0.302, 0.169, 1.0)
\t\t\tborder_col = Color(0.475, 0.855, 0.569, 1.0)
\t\telif is_vis:
\t\t\tfill_col = Color(0.240, 0.190, 0.130, 1.0)
\t\t\tborder_col = UiTheme.COL_GOLD

\t\tgraph_canvas.draw_circle(Vector2(nx, ny), node_r, fill_col)
\t\tgraph_canvas.draw_arc(Vector2(nx, ny), node_r, 0.0, TAU, 24, border_col, 2.0 if is_cur else 1.5)
\t\tif hub_done:
\t\t\tgraph_canvas.draw_string(font, Vector2(nx - 8, ny + 4), "✓", HORIZONTAL_ALIGNMENT_CENTER, 16.0, 10, Color(0.663, 0.961, 0.722, 1.0))

\t\tvar lbl_txt: String = str(n["label"]) if is_vis else "???"
\t\tvar lbl_col: Color = UiTheme.COL_GOLD_LIGHT if is_cur else (UiTheme.COL_PAPER if is_vis else Color(0.620, 0.576, 0.510, 0.55))
\t\tvar lbl_y: float = ny + 26.0 if int(n["chapter"]) != 2 or ny < 220.0 else ny + 24.0
\t\tgraph_canvas.draw_string(font, Vector2(nx - 58, lbl_y), lbl_txt, HORIZONTAL_ALIGNMENT_CENTER, 116.0, 10, lbl_col)

\t# 4. Animated Minh player marker gliding smoothly along easeInOutCubic
\tvar from_n: Dictionary = _get_node_def(from_room_id)
\tvar to_n: Dictionary = _get_node_def(to_room_id)
\tvar cur_x: float = lerpf(float(from_n["x"]), float(to_n["x"]), progress)
\tvar cur_y: float = lerpf(float(from_n["y"]), float(to_n["y"]), progress)
\tvar halo_r: float = 18.0 + sin(Time.get_ticks_msec() * 0.008) * 3.0
\tgraph_canvas.draw_circle(Vector2(cur_x, cur_y), halo_r, Color(0.910, 0.773, 0.278, 0.22))
\tgraph_canvas.draw_arc(Vector2(cur_x, cur_y), halo_r - 2.0, 0.0, TAU, 28, Color(0.910, 0.773, 0.278, 0.85), 1.6)
\tgraph_canvas.draw_circle(Vector2(cur_x, cur_y), 6.0, UiTheme.COL_GOLD_LIGHT)
\tgraph_canvas.draw_arc(Vector2(cur_x, cur_y), 6.0, 0.0, TAU, 20, UiTheme.COL_INK, 1.5)

\t# Name pill above marker
\tvar tag_txt: String = GameState.player_name
\tvar tw: float = maxf(46.0, float(tag_txt.length()) * 7.2 + 14.0)
\tvar bx: float = cur_x - tw * 0.5
\tvar by: float = cur_y - 34.0
\tgraph_canvas.draw_rect(Rect2(bx, by, tw, 17), Color(0.043, 0.039, 0.035, 0.94), true)
\tgraph_canvas.draw_rect(Rect2(bx, by, tw, 17), UiTheme.COL_GOLD_LIGHT, false, 1.2)
\tgraph_canvas.draw_string(font, Vector2(bx, by + 12), tag_txt, HORIZONTAL_ALIGNMENT_CENTER, tw, 10, UiTheme.COL_GOLD_LIGHT)
`;
}

export function buildCinematicUiGd(): string {
  return `extends CanvasLayer

signal sequence_completed(seq_id: String)

const UiTheme = preload("res://scripts/ui_theme.gd")

const SEQUENCES: Dictionary = {
\t"rally_17_8": [
\t\t{"speaker": "Quảng trường Nhà hát Lớn · Chiều 17/8/1945", "col": [0.910, 0.773, 0.278], "line": "Hàng vạn người đứng kín mặt sân dưới ánh chiều vàng rực. Ai nấy đều nín thở chờ đợi."},
\t\t{"speaker": "Người dân trong hàng ngũ", "col": [0.918, 0.886, 0.816], "line": "Tiếng trống ngực dồn dập khi lính Bảo an đứng dọc hàng rào. Bàn tay bạn siết chặt cán cờ giấu trong áo."},
\t\t{"speaker": "Tiếng reo dậy đất trời", "col": [0.839, 0.204, 0.165], "line": "Một lá cờ đỏ sao vàng khổng lồ đột ngột buông xuống từ ban công Nhà hát Lớn!"},
\t\t{"speaker": "Minh", "col": [0.910, 0.773, 0.278], "line": "Tiến quân ca vang lên khắp quảng trường. Cờ của bạn hòa vào biển cờ đỏ — cuộc mít tinh đã đổi chủ!"},
\t],
\t"hoist_palace": [
\t\t{"speaker": "Sân Phủ Khâm sai Bắc Bộ · Chiều 19/8/1945", "col": [0.910, 0.773, 0.278], "line": "Cánh cổng sắt đã mở toang. Dưới chân cột cờ cao vút, hàng ngàn ánh mắt ngước lên bầu trời thu."},
\t\t{"speaker": "Minh", "col": [0.910, 0.773, 0.278], "line": "Bạn kéo căng sợi dây ròng rọc. Lá cờ đỏ sao vàng lướt nhẹ lên cao giữa tiếng vỗ tay dậy sóng."},
\t\t{"speaker": "Hà Nội · 19/8/1945", "col": [0.839, 0.204, 0.165], "line": "Lá cờ đã chạm đỉnh cột, tung bay kiêu hãnh giữa nền trời xanh ngắt. Từ đây, chính quyền đã về tay nhân dân!"},
\t],
\t"declaration_2_9": [
\t\t{"speaker": "Quảng trường Ba Đình · 14:00 ngày 2/9/1945", "col": [0.910, 0.773, 0.278], "line": "Nắng thu Ba Đình rực rỡ chưa từng thấy. Năm mươi vạn đồng bào tề tựu dưới rừng cờ đỏ sao vàng."},
\t\t{"speaker": "Lễ đài gỗ · Ba Đình", "col": [0.918, 0.886, 0.816], "line": "Trên lễ đài cao giữa quảng trường, vị Chủ tịch giản dị trong bộ áo kaki bước ra trước micro."},
\t\t{"speaker": "Chủ tịch Hồ Chí Minh", "col": [0.965, 0.820, 0.333], "line": "\\"Tôi nói đồng bào nghe rõ không?\\" — Biển người năm mươi vạn trái tim đồng thanh hô vang: \\"RÕ!\\""},
\t\t{"speaker": "Tuyên ngôn Độc lập (2/9/1945)", "col": [0.965, 0.820, 0.333], "line": "\\"Tất cả mọi người đều sinh ra có quyền bình đẳng... quyền được sống, quyền tự do và quyền mưu cầu hạnh phúc.\\""},
\t\t{"speaker": "Minh · Khởi đầu kỷ nguyên Độc lập", "col": [0.910, 0.773, 0.278], "line": "\\"Nước Việt Nam có quyền hưởng tự do và độc lập, và sự thật đã thành một nước tự do độc lập.\\""},
\t],
}

var is_open: bool = false
var current_seq: String = ""
var frame_idx: int = 0
var time_sec: float = 0.0
var fade_alpha: float = 1.0

var art_canvas: Control
var speaker_label: Label
var subtitle_label: Label
var dots_box: HBoxContainer
var next_btn: Button
var skip_btn: Button

func _ready() -> void:
\tlayer = 50
\t_build_ui()
\tvisible = false

func _build_ui() -> void:
\tvar bg := ColorRect.new()
\tbg.color = UiTheme.COL_INK
\tbg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\tadd_child(bg)

\tart_canvas = Control.new()
\tart_canvas.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\tart_canvas.draw.connect(_draw_frame)
\tart_canvas.gui_input.connect(_on_canvas_input)
\tadd_child(art_canvas)

\t# Subtle bottom subtitle readability gradient strip
\tvar sub_wrap := Control.new()
\tsub_wrap.anchor_left = 0.0
\tsub_wrap.anchor_right = 1.0
\tsub_wrap.anchor_top = 1.0
\tsub_wrap.anchor_bottom = 1.0
\tsub_wrap.offset_top = -175
\tsub_wrap.offset_bottom = -42
\tsub_wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
\tadd_child(sub_wrap)

\tvar sub_v := VBoxContainer.new()
\tsub_v.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\tsub_v.alignment = BoxContainer.ALIGNMENT_END
\tsub_v.add_theme_constant_override("separation", 6)
\tsub_v.mouse_filter = Control.MOUSE_FILTER_IGNORE
\tsub_wrap.add_child(sub_v)

\tspeaker_label = Label.new()
\tspeaker_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
\tspeaker_label.add_theme_font_size_override("font_size", 22)
\tspeaker_label.add_theme_color_override("font_outline_color", Color(0.043, 0.039, 0.035, 1.0))
\tspeaker_label.add_theme_constant_override("outline_size", 6)
\tsub_v.add_child(speaker_label)

\tsubtitle_label = Label.new()
\tsubtitle_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
\tsubtitle_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tsubtitle_label.custom_minimum_size = Vector2(920, 0)
\tsubtitle_label.add_theme_font_size_override("font_size", 19)
\tsubtitle_label.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0, 1.0))
\tsubtitle_label.add_theme_color_override("font_outline_color", Color(0.043, 0.039, 0.035, 1.0))
\tsubtitle_label.add_theme_constant_override("outline_size", 6)
\tsub_v.add_child(subtitle_label)

\t# Bottom unobtrusive controls
\tvar bar := HBoxContainer.new()
\tbar.anchor_left = 0.0
\tbar.anchor_right = 1.0
\tbar.anchor_top = 1.0
\tbar.anchor_bottom = 1.0
\tbar.offset_top = -36
\tbar.offset_bottom = -8
\tbar.alignment = BoxContainer.ALIGNMENT_CENTER
\tbar.add_theme_constant_override("separation", 18)
\tadd_child(bar)

\tdots_box = HBoxContainer.new()
\tdots_box.add_theme_constant_override("separation", 6)
\tbar.add_child(dots_box)

\tnext_btn = Button.new()
\tnext_btn.focus_mode = Control.FOCUS_NONE
\tnext_btn.text = "Tiếp tục"
\tUiTheme.style_button(next_btn, "ghost", 12)
\tnext_btn.pressed.connect(advance)
\tbar.add_child(next_btn)

\tskip_btn = Button.new()
\tskip_btn.focus_mode = Control.FOCUS_NONE
\tskip_btn.text = "Bỏ qua"
\tUiTheme.style_button(skip_btn, "ghost", 12)
\tskip_btn.pressed.connect(complete_now)
\tbar.add_child(skip_btn)

func play(seq_id: String) -> void:
\tif not SEQUENCES.has(seq_id):
\t\tsequence_completed.emit(seq_id)
\t\treturn
\tcurrent_seq = seq_id
\tframe_idx = 0
\tfade_alpha = 0.0
\tis_open = true
\tvisible = true
\t_refresh_labels()
\tSoundEngine.play_sfx("paper")

func _refresh_labels() -> void:
\tvar frames: Array = SEQUENCES[current_seq]
\tvar f: Dictionary = frames[frame_idx]
\tvar c_arr: Array = f["col"]
\tspeaker_label.text = str(f["speaker"])
\tspeaker_label.add_theme_color_override("font_color", Color(float(c_arr[0]), float(c_arr[1]), float(c_arr[2]), 1.0))
\tsubtitle_label.text = str(f["line"])
\tnext_btn.text = "Tiếp tục" if frame_idx < frames.size() - 1 else "Hoàn tất"
\tfor c in dots_box.get_children():
\t\tdots_box.remove_child(c)
\t\tc.queue_free()
\tfor i in range(frames.size()):
\t\tvar dot := ColorRect.new()
\t\tdot.custom_minimum_size = Vector2(8, 8)
\t\tdot.color = Color(0.965, 0.820, 0.333, 1.0) if i == frame_idx else Color(0.918, 0.886, 0.816, 0.35)
\t\tdots_box.add_child(dot)
\tart_canvas.queue_redraw()

func advance() -> void:
\tif not is_open:
\t\treturn
\tvar frames: Array = SEQUENCES[current_seq]
\tif frame_idx < frames.size() - 1:
\t\tframe_idx += 1
\t\tfade_alpha = 0.0
\t\t_refresh_labels()
\t\tSoundEngine.play_sfx("paper")
\telse:
\t\tcomplete_now()

func complete_now() -> void:
\tif not is_open:
\t\treturn
\tSoundEngine.play_sfx("stamp_success")
\tvar done_id: String = current_seq
\tis_open = false
\tvisible = false
\tsequence_completed.emit(done_id)

func _on_canvas_input(event: InputEvent) -> void:
\tif is_open and event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
\t\tadvance()

func _input(event: InputEvent) -> void:
\tif not is_open:
\t\treturn
\tif event is InputEventKey and event.pressed and not event.echo:
\t\tvar code: Key = event.physical_keycode
\t\tif code == KEY_SPACE or code == KEY_ENTER or code == KEY_Z or code == KEY_RIGHT:
\t\t\tget_viewport().set_input_as_handled()
\t\t\tadvance()
\t\telif code == KEY_ESCAPE:
\t\t\tget_viewport().set_input_as_handled()
\t\t\tcomplete_now()

func _process(delta: float) -> void:
\tif not is_open:
\t\treturn
\ttime_sec += delta
\tfade_alpha = minf(1.0, fade_alpha + delta * 2.4)
\tart_canvas.queue_redraw()

func _draw_sky_grad(w: float, h: float, c_top: Color, c_mid: Color, c_bot: Color) -> void:
\tvar bands: int = 24
\tfor i in range(bands):
\t\tvar t0: float = float(i) / float(bands)
\t\tvar t1: float = float(i + 1) / float(bands)
\t\tvar c: Color = c_top.lerp(c_mid, t0 * 2.0) if t0 < 0.5 else c_mid.lerp(c_bot, (t0 - 0.5) * 2.0)
\t\tart_canvas.draw_rect(Rect2(0, t0 * h, w, (t1 - t0) * h + 1.0), c, true)

func _draw_star(center: Vector2, r: float, col: Color) -> void:
\tvar pts := PackedVector2Array()
\tfor i in range(10):
\t\tvar rad: float = r if (i % 2 == 0) else r * 0.39
\t\tvar ang: float = -PI * 0.5 + float(i) * PI / 5.0
\t\tpts.append(center + Vector2(cos(ang), sin(ang)) * rad)
\tart_canvas.draw_colored_polygon(pts, col)

func _draw_waving_flag(pole_top: Vector2, fw: float, fh: float, star_r: float) -> void:
\tvar wave: float = sin(time_sec * 3.8 + pole_top.x * 0.02) * 8.0
\tvar pts := PackedVector2Array([
\t\tpole_top,
\t\tpole_top + Vector2(fw * 0.5, -6.0 + wave),
\t\tpole_top + Vector2(fw, 6.0 - wave * 0.6),
\t\tpole_top + Vector2(fw - 6.0, fh + 6.0 - wave * 0.6),
\t\tpole_top + Vector2(fw * 0.5, fh - 6.0 + wave),
\t\tpole_top + Vector2(0.0, fh),
\t])
\tart_canvas.draw_colored_polygon(pts, Color(0.820, 0.176, 0.141, 1.0))
\t_draw_star(pole_top + Vector2(fw * 0.49, fh * 0.48 + wave * 0.5), star_r, Color(0.965, 0.820, 0.333, 1.0))

func _draw_crowd(w: float, base_y: float, count: int, col: Color, raised_arms: bool, flag_indices: Array) -> void:
\tfor i in range(count):
\t\tvar x: float = (w / float(maxi(1, count - 1))) * float(i) + sin(float(i) * 3.7) * 14.0
\t\tvar ch: float = 76.0 + float((i * 23) % 44)
\t\tvar y: float = base_y - ch
\t\tart_canvas.draw_circle(Vector2(x, y + 12.0), 17.0, col)
\t\tvar body := PackedVector2Array([
\t\t\tVector2(x - 28.0, base_y + 20.0),
\t\t\tVector2(x - 22.0, y + 28.0),
\t\t\tVector2(x, y + 24.0),
\t\t\tVector2(x + 22.0, y + 28.0),
\t\t\tVector2(x + 28.0, base_y + 20.0),
\t\t])
\t\tart_canvas.draw_colored_polygon(body, col)
\t\tif raised_arms and (i % 2 == 0):
\t\t\tvar sgn: float = 1.0 if (i % 4 == 0) else -1.0
\t\t\tvar bob: float = sin(time_sec * 4.5 + float(i)) * 4.0
\t\t\tart_canvas.draw_line(Vector2(x + 12.0 * sgn, y + 34.0), Vector2(x + 22.0 * sgn, y - 34.0 - float((i % 3) * 10) + bob), col, 10.0)
\t\tif flag_indices.has(i):
\t\t\tart_canvas.draw_line(Vector2(x + 18.0, y + 30.0), Vector2(x + 22.0, y - 108.0), Color(0.357, 0.247, 0.133, 1.0), 4.0)
\t\t\t_draw_waving_flag(Vector2(x + 22.0, y - 108.0), 66.0, 44.0, 12.0)

func _draw_frame() -> void:
\tvar w: float = art_canvas.size.x
\tvar h: float = art_canvas.size.y
\tvar sx: float = w / 1280.0
\tvar sy: float = h / 720.0
\tvar c_gold := Color(0.965, 0.820, 0.333, 1.0)
\tvar c_cream := Color(0.941, 0.910, 0.831, 1.0)
\tvar c_red := Color(0.784, 0.157, 0.125, 1.0)

\tif current_seq == "rally_17_8":
\t\tif frame_idx == 0:
\t\t\t_draw_sky_grad(w, h, Color(0.106, 0.122, 0.204, 1.0), Color(0.427, 0.271, 0.196, 1.0), Color(0.831, 0.608, 0.259, 1.0))
\t\t\tart_canvas.draw_circle(Vector2(w * 0.5, 280.0 * sy), 150.0 * sx, Color(0.949, 0.757, 0.400, 0.22))
\t\t\tart_canvas.draw_rect(Rect2(240.0 * sx, 210.0 * sy, 800.0 * sx, 270.0 * sy), Color(0.165, 0.125, 0.094, 1.0), true)
\t\t\tart_canvas.draw_colored_polygon(PackedVector2Array([Vector2(220.0 * sx, 210.0 * sy), Vector2(640.0 * sx, 120.0 * sy), Vector2(1060.0 * sx, 210.0 * sy)]), Color(0.122, 0.090, 0.067, 1.0))
\t\t\tart_canvas.draw_rect(Rect2(330.0 * sx, 250.0 * sy, 620.0 * sx, 90.0 * sy), Color(0.231, 0.176, 0.125, 1.0), true)
\t\t\tfor cx in [360.0, 460.0, 560.0, 660.0, 760.0, 860.0]:
\t\t\t\tart_canvas.draw_rect(Rect2(cx * sx, 250.0 * sy, 22.0 * sx, 190.0 * sy), Color(0.294, 0.227, 0.165, 1.0), true)
\t\t\tart_canvas.draw_rect(Rect2(440.0 * sx, 370.0 * sy, 400.0 * sx, 18.0 * sy), Color(0.408, 0.322, 0.231, 1.0), true)
\t\t\t_draw_crowd(w, h - 15.0, 24, Color(0.067, 0.051, 0.039, 1.0), false, [])
\t\telif frame_idx == 1:
\t\t\t_draw_sky_grad(w, h, Color(0.078, 0.075, 0.106, 1.0), Color(0.196, 0.118, 0.102, 1.0), Color(0.310, 0.165, 0.133, 1.0))
\t\t\tart_canvas.draw_colored_polygon(PackedVector2Array([Vector2(480.0 * sx, 0), Vector2(800.0 * sx, 0), Vector2(940.0 * sx, 560.0 * sy), Vector2(340.0 * sx, 560.0 * sy)]), Color(0.949, 0.816, 0.482, 0.11))
\t\t\tart_canvas.draw_rect(Rect2(0, 340.0 * sy, w, h - 340.0 * sy), Color(0.122, 0.094, 0.075, 1.0), true)
\t\t\tart_canvas.draw_rect(Rect2(586.0 * sx, 300.0 * sy, 22.0 * sx, 300.0 * sy), Color(0.290, 0.196, 0.122, 1.0), true)
\t\t\t_draw_waving_flag(Vector2(604.0 * sx, 310.0 * sy), 140.0 * sx, 94.0 * sy, 24.0 * sx)
\t\t\tart_canvas.draw_circle(Vector2(598.0 * sx, 430.0 * sy), 38.0 * sx, Color(0.078, 0.059, 0.047, 1.0))
\t\t\tvar pulse_r: float = 0.18 + sin(time_sec * 5.0) * 0.10
\t\t\tart_canvas.draw_rect(Rect2(0, 0, w, h), Color(0.722, 0.145, 0.118, pulse_r), false, 18.0)
\t\telif frame_idx == 2:
\t\t\t_draw_sky_grad(w, h, Color(0.231, 0.102, 0.086, 1.0), Color(0.561, 0.180, 0.118, 1.0), Color(0.910, 0.663, 0.282, 1.0))
\t\t\tart_canvas.draw_colored_polygon(PackedVector2Array([Vector2(640.0 * sx, 280.0 * sy), Vector2(0, 0), Vector2(240.0 * sx, 0)]), Color(0.965, 0.820, 0.333, 0.11))
\t\t\tart_canvas.draw_colored_polygon(PackedVector2Array([Vector2(640.0 * sx, 280.0 * sy), Vector2(1040.0 * sx, 0), Vector2(w, 0)]), Color(0.965, 0.820, 0.333, 0.11))
\t\t\tart_canvas.draw_rect(Rect2(180.0 * sx, 120.0 * sy, 920.0 * sx, 340.0 * sy), Color(0.165, 0.110, 0.086, 1.0), true)
\t\t\tart_canvas.draw_colored_polygon(PackedVector2Array([Vector2(150.0 * sx, 120.0 * sy), Vector2(640.0 * sx, 36.0 * sy), Vector2(1130.0 * sx, 120.0 * sy)]), Color(0.118, 0.078, 0.059, 1.0))
\t\t\tvar sw: float = sin(time_sec * 3.0) * 10.0
\t\t\tvar gflag := PackedVector2Array([Vector2(460.0 * sx, 120.0 * sy), Vector2(820.0 * sx, 120.0 * sy), Vector2(845.0 * sx + sw, 450.0 * sy), Vector2(640.0 * sx, 495.0 * sy), Vector2(435.0 * sx + sw, 446.0 * sy)])
\t\t\tart_canvas.draw_colored_polygon(gflag, c_red)
\t\t\t_draw_star(Vector2(640.0 * sx + sw * 0.4, 290.0 * sy), 76.0 * sx, c_gold)
\t\t\t_draw_crowd(w, h - 5.0, 26, Color(0.071, 0.043, 0.031, 1.0), true, [])
\t\telse:
\t\t\t_draw_sky_grad(w, h, Color(0.427, 0.137, 0.106, 1.0), Color(0.722, 0.294, 0.165, 1.0), Color(0.949, 0.784, 0.416, 1.0))
\t\t\tart_canvas.draw_circle(Vector2(w * 0.5, 360.0 * sy), 240.0 * sx, Color(0.965, 0.820, 0.333, 0.24))
\t\t\t_draw_crowd(w, h, 30, Color(0.102, 0.055, 0.039, 1.0), true, [2, 5, 9, 12, 16, 20, 23, 27])
\t\t\tart_canvas.draw_line(Vector2(100.0 * sx, h), Vector2(146.0 * sx, 160.0 * sy), Color(0.290, 0.196, 0.122, 1.0), 12.0)
\t\t\t_draw_waving_flag(Vector2(148.0 * sx, 164.0 * sy), 420.0 * sx, 200.0 * sy, 54.0 * sx)
\telif current_seq == "hoist_palace":
\t\tif frame_idx == 0:
\t\t\t_draw_sky_grad(w, h, Color(0.118, 0.294, 0.471, 1.0), Color(0.365, 0.573, 0.714, 1.0), Color(0.902, 0.788, 0.557, 1.0))
\t\t\tart_canvas.draw_rect(Rect2(0, 420.0 * sy, w, 300.0 * sy), Color(0.549, 0.431, 0.231, 1.0), true)
\t\t\tart_canvas.draw_rect(Rect2(0, 420.0 * sy, w, 26.0 * sy), Color(0.369, 0.286, 0.153, 1.0), true)
\t\t\tart_canvas.draw_rect(Rect2(632.0 * sx, 80.0 * sy, 16.0 * sx, 540.0 * sy), c_cream, true)
\t\t\tart_canvas.draw_circle(Vector2(640.0 * sx, 76.0 * sy), 14.0 * sx, c_gold)
\t\t\t_draw_waving_flag(Vector2(648.0 * sx, 410.0 * sy), 202.0 * sx, 110.0 * sy, 28.0 * sx)
\t\t\t_draw_crowd(w, h, 26, Color(0.090, 0.071, 0.055, 1.0), false, [])
\t\telif frame_idx == 1:
\t\t\t_draw_sky_grad(w, h, Color(0.106, 0.337, 0.541, 1.0), Color(0.396, 0.631, 0.769, 1.0), Color(0.941, 0.831, 0.608, 1.0))
\t\t\tart_canvas.draw_circle(Vector2(960.0 * sx, 180.0 * sy), 120.0 * sx, Color(1.0, 0.953, 0.769, 0.45))
\t\t\tart_canvas.draw_rect(Rect2(632.0 * sx, 70.0 * sy, 16.0 * sx, 650.0 * sy), c_cream, true)
\t\t\tart_canvas.draw_line(Vector2(658.0 * sx, 80.0 * sy), Vector2(658.0 * sx, h), Color(0.302, 0.239, 0.165, 1.0), 3.0)
\t\t\tart_canvas.draw_circle(Vector2(640.0 * sx, 68.0 * sy), 14.0 * sx, c_gold)
\t\t\t_draw_waving_flag(Vector2(648.0 * sx, 220.0 * sy), 272.0 * sx, 150.0 * sy, 38.0 * sx)
\t\t\t_draw_crowd(w, h, 28, Color(0.090, 0.071, 0.055, 1.0), true, [])
\t\telse:
\t\t\t_draw_sky_grad(w, h, Color(0.078, 0.302, 0.522, 1.0), Color(0.310, 0.588, 0.788, 1.0), Color(0.961, 0.863, 0.624, 1.0))
\t\t\tart_canvas.draw_colored_polygon(PackedVector2Array([Vector2(640.0 * sx, 120.0 * sy), Vector2(0, 0), Vector2(320.0 * sx, 0)]), Color(1.0, 0.953, 0.769, 0.16))
\t\t\tart_canvas.draw_colored_polygon(PackedVector2Array([Vector2(640.0 * sx, 120.0 * sy), Vector2(960.0 * sx, 0), Vector2(w, 0)]), Color(1.0, 0.953, 0.769, 0.16))
\t\t\tart_canvas.draw_circle(Vector2(640.0 * sx, 140.0 * sy), 180.0 * sx, Color(1.0, 0.953, 0.769, 0.22))
\t\t\tart_canvas.draw_rect(Rect2(420.0 * sx, 96.0 * sy, 18.0 * sx, 624.0 * sy), c_cream, true)
\t\t\tart_canvas.draw_circle(Vector2(429.0 * sx, 92.0 * sy), 16.0 * sx, c_gold)
\t\t\t_draw_waving_flag(Vector2(438.0 * sx, 112.0 * sy), 440.0 * sx, 224.0 * sy, 62.0 * sx)
\t\t\t_draw_crowd(w, h, 28, Color(0.090, 0.071, 0.055, 1.0), true, [3, 8, 19, 24])
\telse:
\t\t# declaration_2_9 (5 frames)
\t\tif frame_idx == 0:
\t\t\t_draw_sky_grad(w, h, Color(0.106, 0.353, 0.580, 1.0), Color(0.467, 0.694, 0.839, 1.0), Color(0.965, 0.878, 0.635, 1.0))
\t\t\tart_canvas.draw_circle(Vector2(640.0 * sx, 180.0 * sy), 180.0 * sx, Color(1.0, 0.969, 0.839, 0.38))
\t\t\tart_canvas.draw_rect(Rect2(470.0 * sx, 310.0 * sy, 340.0 * sx, 160.0 * sy), Color(0.431, 0.306, 0.180, 1.0), true)
\t\t\tart_canvas.draw_rect(Rect2(450.0 * sx, 294.0 * sy, 380.0 * sx, 24.0 * sy), Color(0.620, 0.463, 0.294, 1.0), true)
\t\t\tart_canvas.draw_rect(Rect2(598.0 * sx, 330.0 * sy, 84.0 * sx, 54.0 * sy), c_red, true)
\t\t\t_draw_star(Vector2(640.0 * sx, 357.0 * sy), 14.0 * sx, c_gold)
\t\t\tart_canvas.draw_rect(Rect2(330.0 * sx, 70.0 * sy, 12.0 * sx, 440.0 * sy), c_cream, true)
\t\t\t_draw_waving_flag(Vector2(342.0 * sx, 84.0 * sy), 152.0 * sx, 80.0 * sy, 20.0 * sx)
\t\t\t_draw_crowd(w, h, 34, Color(0.122, 0.082, 0.055, 1.0), false, [1, 4, 8, 13, 19, 24, 28, 31])
\t\telif frame_idx == 1:
\t\t\t_draw_sky_grad(w, h, Color(0.118, 0.322, 0.502, 1.0), Color(0.580, 0.741, 0.831, 1.0), Color(0.961, 0.859, 0.627, 1.0))
\t\t\tart_canvas.draw_colored_polygon(PackedVector2Array([Vector2(640.0 * sx, 210.0 * sy), Vector2(0, 0), Vector2(180.0 * sx, 0)]), Color(1.0, 0.969, 0.839, 0.16))
\t\t\tart_canvas.draw_colored_polygon(PackedVector2Array([Vector2(640.0 * sx, 210.0 * sy), Vector2(1100.0 * sx, 0), Vector2(w, 0)]), Color(1.0, 0.969, 0.839, 0.16))
\t\t\tart_canvas.draw_rect(Rect2(380.0 * sx, 180.0 * sy, 520.0 * sx, 540.0 * sy), Color(0.549, 0.118, 0.094, 0.22), true)
\t\t\tart_canvas.draw_rect(Rect2(440.0 * sx, 420.0 * sy, 400.0 * sx, 300.0 * sy), Color(0.365, 0.259, 0.153, 1.0), true)
\t\t\tart_canvas.draw_rect(Rect2(420.0 * sx, 400.0 * sy, 440.0 * sx, 28.0 * sy), Color(0.557, 0.408, 0.243, 1.0), true)
\t\t\tart_canvas.draw_circle(Vector2(640.0 * sx, 260.0 * sy), 38.0 * sx, Color(0.165, 0.133, 0.106, 1.0))
\t\t\tart_canvas.draw_colored_polygon(PackedVector2Array([Vector2(562.0 * sx, 404.0 * sy), Vector2(586.0 * sx, 304.0 * sy), Vector2(694.0 * sx, 304.0 * sy), Vector2(718.0 * sx, 404.0 * sy)]), Color(0.557, 0.506, 0.408, 1.0))
\t\t\tart_canvas.draw_rect(Rect2(636.0 * sx, 328.0 * sy, 8.0 * sx, 82.0 * sy), Color(0.118, 0.110, 0.102, 1.0), true)
\t\t\tart_canvas.draw_circle(Vector2(640.0 * sx, 318.0 * sy), 14.0 * sx, Color(0.231, 0.216, 0.196, 1.0))
\t\t\tart_canvas.draw_arc(Vector2(640.0 * sx, 318.0 * sy), 14.0 * sx, 0.0, TAU, 24, UiTheme.COL_GOLD, 2.0)
\t\telif frame_idx == 2:
\t\t\t_draw_sky_grad(w, h, Color(0.600, 0.165, 0.118, 1.0), Color(0.831, 0.455, 0.180, 1.0), Color(0.965, 0.847, 0.494, 1.0))
\t\t\tfor i in range(4):
\t\t\t\tvar base_r: float = [140.0, 240.0, 350.0, 470.0][i]
\t\t\t\tvar rr: float = (base_r + fmod(time_sec * 42.0, 90.0)) * sx
\t\t\t\tart_canvas.draw_arc(Vector2(640.0 * sx, 280.0 * sy), rr, 0.0, TAU, 48, Color(1.0, 0.969, 0.839, maxf(0.06, 0.38 - float(i) * 0.08)), 3.0)
\t\t\t_draw_star(Vector2(640.0 * sx, 220.0 * sy), 54.0 * sx, c_gold)
\t\t\t_draw_crowd(w, h, 36, Color(0.102, 0.051, 0.031, 1.0), true, [0, 3, 7, 11, 15, 20, 24, 29, 33])
\t\telif frame_idx == 3:
\t\t\t_draw_sky_grad(w, h, Color(0.106, 0.306, 0.502, 1.0), Color(0.310, 0.588, 0.769, 1.0), Color(0.969, 0.890, 0.659, 1.0))
\t\t\tvar doves: Array = [Vector2(240, 180), Vector2(340, 140), Vector2(910, 160), Vector2(1020, 210)]
\t\t\tfor i in range(doves.size()):
\t\t\t\tvar dv: Vector2 = doves[i]
\t\t\t\tvar flap: float = sin(time_sec * 5.0 + float(i) * 1.3) * 8.0
\t\t\t\tvar bx: float = dv.x * sx + sin(time_sec * 0.6 + float(i)) * 18.0
\t\t\t\tvar by: float = dv.y * sy
\t\t\t\tart_canvas.draw_line(Vector2(bx - 22.0, by - flap), Vector2(bx, by), Color(1.0, 0.976, 0.902, 1.0), 3.5)
\t\t\t\tart_canvas.draw_line(Vector2(bx, by), Vector2(bx + 22.0, by - flap), Color(1.0, 0.976, 0.902, 1.0), 3.5)
\t\t\tart_canvas.draw_rect(Rect2(372.0 * sx, 102.0 * sy, 14.0 * sx, 618.0 * sy), c_cream, true)
\t\t\t_draw_waving_flag(Vector2(380.0 * sx, 110.0 * sy), 520.0 * sx, 250.0 * sy, 74.0 * sx)
\t\telse:
\t\t\t_draw_sky_grad(w, h, Color(0.149, 0.110, 0.078, 1.0), Color(0.620, 0.231, 0.118, 1.0), Color(1.0, 0.941, 0.729, 1.0))
\t\t\tart_canvas.draw_circle(Vector2(640.0 * sx, 400.0 * sy), 240.0 * sx, Color(1.0, 0.949, 0.722, 0.52))
\t\t\tart_canvas.draw_colored_polygon(PackedVector2Array([Vector2(640.0 * sx, 400.0 * sy), Vector2(0, 0), Vector2(260.0 * sx, 0)]), Color(1.0, 0.949, 0.722, 0.16))
\t\t\tart_canvas.draw_colored_polygon(PackedVector2Array([Vector2(640.0 * sx, 400.0 * sy), Vector2(500.0 * sx, 0), Vector2(780.0 * sx, 0)]), Color(1.0, 0.949, 0.722, 0.14))
\t\t\tart_canvas.draw_colored_polygon(PackedVector2Array([Vector2(640.0 * sx, 400.0 * sy), Vector2(1020.0 * sx, 0), Vector2(w, 0)]), Color(1.0, 0.949, 0.722, 0.16))
\t\t\t_draw_crowd(w, h, 32, Color(0.141, 0.071, 0.043, 1.0), true, [2, 6, 11, 16, 21, 26, 29])

\t# Gentle bottom readability gradient (no box!)
\tvar grad_h: float = 210.0
\tfor i in range(18):
\t\tvar t: float = float(i) / 18.0
\t\tvar a: float = t * t * 0.80
\t\tart_canvas.draw_rect(Rect2(0, h - grad_h + t * grad_h, w, grad_h / 18.0 + 1.0), Color(0.043, 0.039, 0.035, a), true)

\t# Smooth black crossfade on frame transition
\tif fade_alpha < 1.0:
\t\tart_canvas.draw_rect(Rect2(0, 0, w, h), Color(0.043, 0.039, 0.035, 1.0 - fade_alpha), true)
`;
}

export function buildDialogueUiGd(): string {
  return `extends CanvasLayer

signal encounter_closed(closing_encounter_id: String)

const UiTheme = preload("res://scripts/ui_theme.gd")

const CMD_TABS: Array = [
\t{"id": "QUAN_SAT", "label": "QUAN SÁT"},
\t{"id": "HANH_DONG", "label": "HÀNH ĐỘNG"},
\t{"id": "TU_LIEU", "label": "TƯ LIỆU"},
\t{"id": "NHUN_NHUONG", "label": "NHÚN NHƯỜNG"},
]

var panel: PanelContainer
var box_anchor: Control
var port_frame: PanelContainer
var speaker_tab: PanelContainer
var mood_label: Label
var trust_tab: PanelContainer
var title_label: Label
var subtitle_label: Label
var trust_label: Label
var close_btn: Button
var portrait_rect: TextureRect
var port_particles: Control
var current_mood: String = "neutral"
var anim_time: float = 0.0
var enter_anim: float = 1.0
var speaker_label: Label
var flavor_label: Label
var body_label: Label
var advance_btn: Button
var special_box: VBoxContainer
var choices_wrap: VBoxContainer
var tabs_row: HBoxContainer
var choices_box: GridContainer
var continue_row: HBoxContainer
var continue_btn: Button

var current_encounter: Dictionary = {}
var current_step_id: String = ""
var is_open: bool = false
var pending_close: bool = false
var trust_score: int = 0
var command_filter: String = ""
var _visible_choices: Array = []

# Typewriter state (line-by-line, matching EncounterBox.tsx)
var active_lines: Array = []
var line_index: int = 0
var revealed_chars: int = 0
var type_accum: float = 0.0
var caret_timer: float = 0.0

# Special mode: knock_code (6 taps with real interval timing!)
var knock_intervals: Array = []
var last_knock_ms: int = -1
var knock_feedback: String = ""
var knock_dots_row: HBoxContainer = null
var knock_btn: Button = null
var knock_status: Label = null
var knock_reset_btn: Button = null

# Special mode: heartbeat_flag (4 timed phases: 0->1->2->3 at 2.1s, 4.5s, 7.0s)
var rally_elapsed: float = 0.0
var rally_phase: int = 0
var rally_active: bool = false
var _rally_beat_accum: float = 0.0
var current_portrait_id: String = "narrator"
var rally_msg_label: Label = null
var rally_badge_label: Label = null
var rally_dot: ColorRect = null
var rally_btn: Button = null

# Special mode: hoist_flag (+25% each press)
var hoist_progress: int = 0
var hoist_bar: ProgressBar = null
var hoist_lbl: Label = null

func _ready() -> void:
\tlayer = 25
\t_build_ui()
\thide_dialogue(false)

func _make_tab_style(bg: Color, border: Color, border_w: int = 2, pad_h: int = 14, pad_v: int = 5) -> StyleBoxFlat:
\tvar sb := StyleBoxFlat.new()
\tsb.bg_color = bg
\tsb.border_color = border
\tsb.border_width_left = border_w
\tsb.border_width_right = border_w
\tsb.border_width_top = border_w
\tsb.border_width_bottom = 0
\tsb.content_margin_left = pad_h
\tsb.content_margin_right = pad_h
\tsb.content_margin_top = pad_v
\tsb.content_margin_bottom = pad_v
\treturn sb

func _mood_vi(mood: String) -> String:
\tmatch mood:
\t\t"hostile": return "GAY GẮT"
\t\t"hopeful": return "HY VỌNG"
\t\t"tears": return "CẢM ĐỘNG"
\t\t"tense": return "CĂNG THẲNG"
\t\t"stern": return "NGHIÊM KHẮC"
\t\t_: return "TRẦM TĨNH"

func _build_ui() -> void:
\t# Bottom-centered ink-panel matching EncounterBox.tsx & hand-drawn sketch (pop-out portrait + flush nameplate + 3-col choices)
\tvar wrap := Control.new()
\twrap.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\twrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
\tadd_child(wrap)

\tbox_anchor = Control.new()
\tbox_anchor.anchor_left = 0.5
\tbox_anchor.anchor_right = 0.5
\tbox_anchor.anchor_top = 1.0
\tbox_anchor.anchor_bottom = 1.0
\tbox_anchor.offset_left = -490
\tbox_anchor.offset_right = 490
\tbox_anchor.offset_top = -280
\tbox_anchor.offset_bottom = -18
\tbox_anchor.clip_contents = false
\tbox_anchor.mouse_filter = Control.MOUSE_FILTER_IGNORE
\twrap.add_child(box_anchor)

\t# Main box body
\tpanel = PanelContainer.new()
\tpanel.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\tpanel.grow_vertical = Control.GROW_DIRECTION_BEGIN
\tpanel.add_theme_stylebox_override("panel", UiTheme.make_style(Color(0.055, 0.047, 0.042, 0.96), Color(0.851, 0.816, 0.741, 0.85), 2, 18, 14, 0))
\tbox_anchor.add_child(panel)

\tvar root_v := VBoxContainer.new()
\troot_v.add_theme_constant_override("separation", 10)
\tpanel.add_child(root_v)

\t# Top dialogue block offset right of the popping portrait
\tvar text_indent := MarginContainer.new()
\ttext_indent.add_theme_constant_override("margin_left", 156)
\ttext_indent.add_theme_constant_override("margin_right", 4)
\ttext_indent.custom_minimum_size = Vector2(0, 90)
\troot_v.add_child(text_indent)

\tvar text_v := VBoxContainer.new()
\ttext_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\ttext_v.add_theme_constant_override("separation", 4)
\ttext_indent.add_child(text_v)

\tvar flavor_row := HBoxContainer.new()
\tflavor_row.add_theme_constant_override("separation", 10)
\ttext_v.add_child(flavor_row)

\tflavor_label = Label.new()
\tflavor_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tflavor_label.clip_text = true
\tflavor_label.add_theme_font_size_override("font_size", 12)
\tflavor_label.add_theme_color_override("font_color", UiTheme.COL_MUTED)
\tflavor_row.add_child(flavor_label)

\ttitle_label = Label.new()
\ttitle_label.add_theme_font_size_override("font_size", 11)
\ttitle_label.add_theme_color_override("font_color", Color(0.620, 0.576, 0.510, 0.78))
\ttitle_label.clip_text = true
\ttitle_label.custom_minimum_size = Vector2(180, 0)
\ttitle_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
\tflavor_row.add_child(title_label)

\tsubtitle_label = Label.new()
\tsubtitle_label.visible = false
\tflavor_row.add_child(subtitle_label)

\tbody_label = Label.new()
\tbody_label.size_flags_vertical = Control.SIZE_EXPAND_FILL
\tbody_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tbody_label.mouse_filter = Control.MOUSE_FILTER_STOP
\tbody_label.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
\tbody_label.gui_input.connect(_on_body_input)
\tbody_label.add_theme_font_size_override("font_size", 16)
\tbody_label.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\ttext_v.add_child(body_label)

\tvar adv_row := HBoxContainer.new()
\tadv_row.alignment = BoxContainer.ALIGNMENT_END
\ttext_v.add_child(adv_row)
\tadvance_btn = Button.new()
\tadvance_btn.focus_mode = Control.FOCUS_NONE
\tadvance_btn.text = "Tiếp tục →"
\tUiTheme.style_button(advance_btn, "ghost", 12)
\tadvance_btn.pressed.connect(_advance_text_or_close)
\tadv_row.add_child(advance_btn)

\t# Special minigame slot
\tspecial_box = VBoxContainer.new()
\tspecial_box.add_theme_constant_override("separation", 8)
\tspecial_box.visible = false
\troot_v.add_child(special_box)

\t# Pending close button row
\tcontinue_row = HBoxContainer.new()
\tcontinue_row.alignment = BoxContainer.ALIGNMENT_END
\tcontinue_row.visible = false
\troot_v.add_child(continue_row)
\tcontinue_btn = Button.new()
\tcontinue_btn.focus_mode = Control.FOCUS_NONE
\tcontinue_btn.text = "Tiếp tục hành trình"
\tUiTheme.style_button(continue_btn, "primary", 13)
\tcontinue_btn.pressed.connect(_on_close_btn_pressed)
\tcontinue_row.add_child(continue_btn)

\t# Horizontal 3-column rectangular choice buttons row (shown immediately when lines finish!)
\tchoices_wrap = VBoxContainer.new()
\tchoices_wrap.add_theme_constant_override("separation", 8)
\tchoices_wrap.visible = false
\troot_v.add_child(choices_wrap)

\tvar sep2 := ColorRect.new()
\tsep2.color = Color(0.918, 0.886, 0.816, 0.16)
\tsep2.custom_minimum_size = Vector2(0, 1)
\tchoices_wrap.add_child(sep2)

\ttabs_row = HBoxContainer.new()
\ttabs_row.add_theme_constant_override("separation", 6)
\ttabs_row.visible = false
\tchoices_wrap.add_child(tabs_row)

\tchoices_box = GridContainer.new()
\tchoices_box.columns = 3
\tchoices_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tchoices_box.add_theme_constant_override("h_separation", 10)
\tchoices_box.add_theme_constant_override("v_separation", 8)
\tchoices_wrap.add_child(choices_box)

\t# Pop-out Portrait overlapping top-left corner (matching EncounterBox.tsx!)
\tport_frame = PanelContainer.new()
\tport_frame.position = Vector2(20, -64)
\tport_frame.size = Vector2(138, 154)
\tport_frame.custom_minimum_size = Vector2(138, 154)
\tport_frame.clip_contents = true
\tport_frame.mouse_filter = Control.MOUSE_FILTER_IGNORE
\tport_frame.add_theme_stylebox_override("panel", UiTheme.make_style(Color(0.078, 0.067, 0.055, 1.0), Color(0.851, 0.816, 0.741, 1.0), 2, 2, 2, 0))
\tbox_anchor.add_child(port_frame)

\tport_particles = Control.new()
\tport_particles.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\tport_particles.mouse_filter = Control.MOUSE_FILTER_IGNORE
\tport_particles.draw.connect(_draw_portrait_particles)
\tport_frame.add_child(port_particles)

\tportrait_rect = TextureRect.new()
\tportrait_rect.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\tportrait_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
\tportrait_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
\tportrait_rect.pivot_offset = Vector2(67, 138)
\tportrait_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
\tport_frame.add_child(portrait_rect)

\t# Flush Top-Edge Crimson Speaker Nameplate Tab ("Tên nv") directly right of popping portrait
\tvar name_bar := HBoxContainer.new()
\tname_bar.position = Vector2(170, -32)
\tname_bar.add_theme_constant_override("separation", 10)
\tname_bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
\tbox_anchor.add_child(name_bar)

\tspeaker_tab = PanelContainer.new()
\tspeaker_tab.add_theme_stylebox_override("panel", _make_tab_style(UiTheme.COL_CRIMSON, Color(0.851, 0.816, 0.741, 1.0), 2, 16, 5))
\tname_bar.add_child(speaker_tab)

\tspeaker_label = Label.new()
\tspeaker_label.add_theme_font_size_override("font_size", 14)
\tspeaker_label.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\tspeaker_tab.add_child(speaker_label)

\tmood_label = Label.new()
\tmood_label.size_flags_vertical = Control.SIZE_SHRINK_END
\tmood_label.add_theme_font_size_override("font_size", 10)
\tmood_label.add_theme_color_override("font_color", UiTheme.COL_GOLD)
\tname_bar.add_child(mood_label)

\t# Flush Top-Right Tabs (Trust + Close [Esc]) sitting right on the top border
\tvar right_tabs := HBoxContainer.new()
\tright_tabs.anchor_left = 1.0
\tright_tabs.anchor_right = 1.0
\tright_tabs.offset_left = -260
\tright_tabs.offset_right = -14
\tright_tabs.offset_top = -31
\tright_tabs.offset_bottom = 0
\tright_tabs.alignment = BoxContainer.ALIGNMENT_END
\tright_tabs.add_theme_constant_override("separation", 8)
\tbox_anchor.add_child(right_tabs)

\ttrust_tab = PanelContainer.new()
\ttrust_tab.add_theme_stylebox_override("panel", _make_tab_style(Color(0.078, 0.067, 0.055, 0.98), Color(0.831, 0.608, 0.259, 0.85), 2, 12, 4))
\ttrust_tab.visible = false
\tright_tabs.add_child(trust_tab)

\ttrust_label = Label.new()
\ttrust_label.add_theme_font_size_override("font_size", 12)
\ttrust_label.add_theme_color_override("font_color", UiTheme.COL_GOLD)
\ttrust_tab.add_child(trust_label)

\tclose_btn = Button.new()
\tclose_btn.focus_mode = Control.FOCUS_NONE
\tclose_btn.text = "Đóng [Esc]"
\tclose_btn.add_theme_stylebox_override("normal", _make_tab_style(Color(0.078, 0.067, 0.055, 0.98), Color(0.851, 0.816, 0.741, 0.85), 2, 12, 4))
\tclose_btn.add_theme_stylebox_override("hover", _make_tab_style(Color(0.18, 0.14, 0.11, 1.0), UiTheme.COL_PAPER, 2, 12, 4))
\tclose_btn.add_theme_stylebox_override("pressed", _make_tab_style(UiTheme.COL_CRIMSON, UiTheme.COL_GOLD_LIGHT, 2, 12, 4))
\tclose_btn.add_theme_color_override("font_color", UiTheme.COL_MUTED)
\tclose_btn.add_theme_color_override("font_hover_color", UiTheme.COL_PAPER)
\tclose_btn.add_theme_font_size_override("font_size", 12)
\tclose_btn.pressed.connect(_on_close_btn_pressed)
\tright_tabs.add_child(close_btn)

func _on_close_btn_pressed() -> void:
\thide_dialogue(true)

func _on_body_input(event: InputEvent) -> void:
\tif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
\t\t_advance_text_or_close()

func _input(event: InputEvent) -> void:
\tif not is_open:
\t\treturn
\tif event is InputEventKey and event.pressed and not event.echo:
\t\tvar code: Key = event.physical_keycode
\t\tif code == KEY_Z or code == KEY_E or code == KEY_SPACE:
\t\t\tif (not _is_all_lines_finished()) or pending_close:
\t\t\t\tget_viewport().set_input_as_handled()
\t\t\t\t_advance_text_or_close()
\t\telif _is_all_lines_finished() and (not pending_close) and str(current_encounter.get("specialMode", "")) == "":
\t\t\tvar idx: int = -1
\t\t\tif code == KEY_1: idx = 0
\t\t\telif code == KEY_2: idx = 1
\t\t\telif code == KEY_3: idx = 2
\t\t\telif code == KEY_4: idx = 3
\t\t\tif idx >= 0 and idx < _visible_choices.size():
\t\t\t\tvar ch_pick: Dictionary = _visible_choices[idx]
\t\t\t\tif _check_choice_locked(ch_pick) == "":
\t\t\t\t\tget_viewport().set_input_as_handled()
\t\t\t\t\t_on_choice_pressed(ch_pick)

func _current_full_line() -> String:
\tif line_index >= 0 and line_index < active_lines.size():
\t\treturn str(active_lines[line_index])
\treturn ""

func _is_line_finished() -> bool:
\treturn revealed_chars >= _current_full_line().length()

func _is_all_lines_finished() -> bool:
\treturn _is_line_finished() and line_index >= active_lines.size() - 1

func _draw_portrait_particles() -> void:
\tif port_particles == null:
\t\treturn
\tvar pc := Color(0.839, 0.204, 0.165, 0.75)
\tif current_mood == "hopeful":
\t\tpc = Color(0.910, 0.773, 0.278, 0.75)
\telif current_mood == "tears":
\t\tpc = Color(0.557, 0.643, 0.722, 0.75)
\tif not _is_line_finished():
\t\tvar mouth_h: float = 1.5 + absf(sin(anim_time * 17.5)) * 4.5
\t\tport_particles.draw_rect(Rect2(58.0, 84.0 - mouth_h * 0.5, 18.0, mouth_h), Color(0.094, 0.086, 0.078, 0.82), true)
\tfor i in range(6):
\t\tvar t: float = fmod(anim_time * 0.26 + float(i) * 0.17, 1.0)
\t\tvar px: float = 14.0 + float((i * 23) % 108) - t * 18.0 + sin(anim_time * 1.8 + float(i)) * 6.0
\t\tvar py: float = 146.0 - t * 140.0
\t\tvar a: float = sin(t * PI) * 0.85
\t\tport_particles.draw_circle(Vector2(px, py), 1.6 + float(i % 2) * 0.9, Color(pc.r, pc.g, pc.b, a))

func _process(delta: float) -> void:
\tif not is_open:
\t\treturn
\tanim_time += delta
\tif enter_anim < 1.0:
\t\tenter_anim = minf(1.0, enter_anim + delta * 3.8)
\t\tvar ease_t: float = 1.0 - pow(1.0 - enter_anim, 3.0)
\t\tif box_anchor != null:
\t\t\tbox_anchor.modulate = Color(1.0, 1.0, 1.0, ease_t)
\tvar speaking_bob: float = (sin(anim_time * 14.0) * -2.0) if (not _is_line_finished()) else 0.0
\tif portrait_rect != null:
\t\tif current_mood == "hostile":
\t\t\tportrait_rect.position = Vector2(sin(anim_time * 42.0) * 2.0, cos(anim_time * 36.0) * 1.2 + speaking_bob)
\t\t\tportrait_rect.rotation = 0.0
\t\t\tportrait_rect.scale = Vector2(1.03, 1.03)
\t\telif current_mood == "tense":
\t\t\tportrait_rect.position = Vector2(sin(anim_time * 18.0) * 1.0, speaking_bob)
\t\t\tportrait_rect.rotation = 0.0
\t\t\tportrait_rect.scale = Vector2(1.01, 1.01)
\t\telif current_mood == "hopeful":
\t\t\tportrait_rect.position = Vector2(0.0, sin(anim_time * 2.4) * -2.6 + speaking_bob)
\t\t\tportrait_rect.rotation = sin(anim_time * 1.8) * 0.025
\t\t\tportrait_rect.scale = Vector2(1.02 + sin(anim_time * 2.4) * 0.015, 1.02 + sin(anim_time * 2.4) * 0.015)
\t\telse:
\t\t\tportrait_rect.position = Vector2(0.0, sin(anim_time * 1.9) * -2.0 + speaking_bob)
\t\t\tportrait_rect.rotation = sin(anim_time * 1.3) * 0.012
\t\t\tportrait_rect.scale = Vector2(1.0 + sin(anim_time * 1.9) * 0.012, 1.0 + sin(anim_time * 1.9) * 0.012)
\tif port_particles != null:
\t\tport_particles.queue_redraw()

\t# Typewriter stepping
\tcaret_timer += delta
\tvar full_line: String = _current_full_line()
\tif revealed_chars < full_line.length():
\t\tvar delay_ms: int = GameState.get_text_delay_ms(GameState.text_speed)
\t\tif delay_ms <= 0:
\t\t\trevealed_chars = full_line.length()
\t\t\t_update_section_visibility()
\t\telse:
\t\t\tvar tick_sec: float = maxf(0.045, float(delay_ms) * 0.002)
\t\t\tvar step_chars: int = 4 if delay_ms <= 12 else (3 if delay_ms <= 25 else 2)
\t\t\ttype_accum += delta
\t\t\tif type_accum >= tick_sec:
\t\t\t\ttype_accum = 0.0
\t\t\t\trevealed_chars = mini(full_line.length(), revealed_chars + step_chars)
\t\t\t\tvar w_hz: float = 370.0 if current_portrait_id in ["chi_hanh", "ba_ba", "minh_nu"] else 280.0
\t\t\t\tSoundEngine.play_whisper(w_hz)
\t\t\t\tif revealed_chars >= full_line.length():
\t\t\t\t\t_update_section_visibility()
\tvar shown: String = full_line.substr(0, revealed_chars)
\tif not _is_line_finished() and int(caret_timer * 4.0) % 2 == 0:
\t\tshown += "▍"
\tbody_label.text = shown

\t# Heartbeat rally 4-phase progression (2.1s, 4.5s, 7.0s)
\tif rally_active:
\t\trally_elapsed += delta
\t\t_rally_beat_accum += delta
\t\tvar beat_iv: float = 0.95 if rally_phase == 0 else (0.72 if rally_phase == 1 else (0.50 if rally_phase == 2 else 0.42))
\t\tif _rally_beat_accum >= beat_iv:
\t\t\t_rally_beat_accum = 0.0
\t\t\tSoundEngine.play_sfx("heartbeat")
\t\tvar next_phase: int = 0
\t\tif rally_elapsed >= 7.0:
\t\t\tnext_phase = 3
\t\telif rally_elapsed >= 4.5:
\t\t\tnext_phase = 2
\t\telif rally_elapsed >= 2.1:
\t\t\tnext_phase = 1
\t\tif next_phase != rally_phase:
\t\t\trally_phase = next_phase
\t\t\t_refresh_heartbeat_ui()
\t\t\tif rally_phase == 3:
\t\t\t\tSoundEngine.play_sfx("stamp_success")
\t\tif rally_dot != null:
\t\t\tif rally_phase == 3:
\t\t\t\trally_dot.color = UiTheme.COL_CRIMSON_LIGHT
\t\t\telse:
\t\t\t\tvar p: float = 0.35 + 0.65 * absf(sin(rally_elapsed * 6.0))
\t\t\t\trally_dot.color = Color(0.831, 0.608, 0.259, p)

func _advance_text_or_close() -> void:
\tSoundEngine.play_sfx("ui_click")
\tif not _is_line_finished():
\t\trevealed_chars = _current_full_line().length()
\t\t_update_section_visibility()
\t\treturn
\tif line_index < active_lines.size() - 1:
\t\tline_index += 1
\t\trevealed_chars = 0
\t\ttype_accum = 0.0
\t\tif GameState.get_text_delay_ms(GameState.text_speed) <= 0:
\t\t\trevealed_chars = _current_full_line().length()
\t\t_update_section_visibility()
\t\treturn
\tif pending_close:
\t\thide_dialogue()

func open_encounter(encounter_id: String) -> void:
\tif not GameState.encounters.has(encounter_id):
\t\tGameState.toast_requested.emit("Không tìm thấy hội thoại: " + encounter_id)
\t\treturn
\tcurrent_encounter = GameState.encounters[encounter_id]
\tcurrent_step_id = str(current_encounter.get("initialStepId", "start"))
\ttrust_score = 0
\tcommand_filter = ""
\tpending_close = false
\tknock_intervals.clear()
\tlast_knock_ms = -1
\tknock_feedback = ""
\trally_elapsed = 0.0
\t_rally_beat_accum = 0.0
\trally_phase = 0
\trally_active = false
\thoist_progress = 0
\tis_open = true
\tenter_anim = 0.0
\tif box_anchor != null:
\t\tbox_anchor.visible = true
\t\tbox_anchor.modulate = Color(1.0, 1.0, 1.0, 0.0)
\t_render_step(current_step_id, [])
\tSoundEngine.play_sfx("modal_open")

func hide_dialogue(emit_closed: bool = true) -> void:
\tvar was_open: bool = is_open
\tvar closing_id: String = str(current_encounter.get("id", ""))
\tis_open = false
\trally_active = false
\tif box_anchor != null:
\t\tbox_anchor.visible = false
\tif was_open and emit_closed:
\t\tSoundEngine.play_sfx("modal_close")
\t\tencounter_closed.emit(closing_id)
\t\tif closing_id == "enc_bd_finale":
\t\t\tGameState.cinematic_requested.emit("declaration_2_9")

func _clear_node(node: Node) -> void:
\tfor c in node.get_children():
\t\tnode.remove_child(c)
\t\tc.queue_free()

func _cmd_vi(cmd: String) -> String:
\tmatch cmd:
\t\t"QUAN_SAT": return "QUAN SÁT"
\t\t"TU_LIEU": return "TƯ LIỆU"
\t\t"NHUN_NHUONG": return "NHÚN NHƯỜNG"
\t\t_: return "HÀNH ĐỘNG"

func _get_step_dict() -> Dictionary:
\tvar steps_raw: Variant = current_encounter.get("steps", {})
\tvar steps: Dictionary = steps_raw if steps_raw is Dictionary else {}
\tif steps.has(current_step_id) and steps[current_step_id] is Dictionary:
\t\treturn steps[current_step_id]
\treturn {}

func _render_step(step_id: String, override_lines: Array) -> void:
\tcurrent_step_id = step_id
\tvar step: Dictionary = _get_step_dict()
\tif step.is_empty():
\t\thide_dialogue()
\t\treturn

\ttitle_label.text = GameState.format_text(str(current_encounter.get("title", "")))
\tsubtitle_label.text = GameState.format_text(str(current_encounter.get("subtitle", "")))
\tvar is_pers: bool = bool(current_encounter.get("isPersuasion", false))
\tif trust_tab != null:
\t\ttrust_tab.visible = is_pers
\tif is_pers:
\t\ttrust_label.text = "Tin cậy: %d/%d" % [trust_score, int(current_encounter.get("requiredTrust", 5))]

\tcurrent_mood = str(step.get("mood", "neutral"))
\tif mood_label != null:
\t\tmood_label.text = _mood_vi(current_mood)
\tif port_frame != null:
\t\tvar port_bd: Color = Color(0.851, 0.816, 0.741, 1.0)
\t\tif current_mood == "hostile":
\t\t\tport_bd = Color(0.839, 0.204, 0.165, 1.0)
\t\telif current_mood == "hopeful":
\t\t\tport_bd = UiTheme.COL_GOLD
\t\telif current_mood == "tears":
\t\t\tport_bd = Color(0.557, 0.643, 0.722, 1.0)
\t\tport_frame.add_theme_stylebox_override("panel", UiTheme.make_style(Color(0.078, 0.067, 0.055, 1.0), port_bd, 2, 2, 2, 0))

\tvar portrait_id: String = str(step.get("portrait", "narrator"))
\tcurrent_portrait_id = portrait_id
\tvar tex: Texture2D = UiTheme.load_tex("res://assets/portraits/%s.png" % portrait_id)
\tif tex == null:
\t\ttex = UiTheme.load_tex("res://assets/portraits/%s.svg" % portrait_id)
\tportrait_rect.texture = tex
\tspeaker_label.text = GameState.format_text(str(step.get("speaker", "")))
\tflavor_label.text = GameState.format_text(str(step.get("flavorText", "")))

\tactive_lines.clear()
\tvar src_lines: Array = override_lines
\tif src_lines.is_empty():
\t\tvar l_raw: Variant = step.get("lines", [])
\t\tsrc_lines = l_raw if l_raw is Array else []
\tfor l in src_lines:
\t\tactive_lines.append(GameState.format_text(str(l)))
\tif active_lines.is_empty():
\t\tactive_lines.append("")
\tline_index = 0
\trevealed_chars = 0
\ttype_accum = 0.0
\tif GameState.get_text_delay_ms(GameState.text_speed) <= 0:
\t\trevealed_chars = _current_full_line().length()

\t_clear_node(special_box)
\tspecial_box.visible = false
\trally_active = false
\tvar spec: String = str(current_encounter.get("specialMode", ""))
\tif spec == "knock_code" and step_id == "knock":
\t\t_setup_knock_ui()
\telif spec == "heartbeat_flag":
\t\t_setup_heartbeat_ui()
\telif spec == "hoist_flag":
\t\t_setup_hoist_ui()

\t_rebuild_tabs_and_choices()
\t_update_section_visibility()

func _update_section_visibility() -> void:
\tvar all_done: bool = _is_all_lines_finished()
\tadvance_btn.visible = not all_done
\tvar spec: String = str(current_encounter.get("specialMode", ""))
\tvar step: Dictionary = _get_step_dict()
\tvar ch_raw: Variant = step.get("choices", [])
\tvar has_choices: bool = (ch_raw is Array) and (not ch_raw.is_empty())

\tcontinue_row.visible = ((spec == "" or current_step_id != "knock") and pending_close and all_done)
\tvar show_std: bool = ((spec == "" or current_step_id != "knock") and (not pending_close) and all_done and has_choices)
\tif spec == "heartbeat_flag" or spec == "hoist_flag":
\t\tshow_std = false
\tchoices_wrap.visible = show_std

func _on_tab_pressed(tab_id: String) -> void:
\tSoundEngine.play_sfx("tab_switch")
\tif command_filter == tab_id:
\t\tcommand_filter = ""
\telse:
\t\tcommand_filter = tab_id
\t_rebuild_tabs_and_choices()

func _rebuild_tabs_and_choices() -> void:
\t_clear_node(tabs_row)
\t_clear_node(choices_box)
\t_visible_choices.clear()

\tvar step: Dictionary = _get_step_dict()
\tvar ch_raw: Variant = step.get("choices", [])
\tvar all_choices: Array = ch_raw if ch_raw is Array else []

\t# Build available command tabs (compact filter tabs ONLY when >1 category and >3 choices, exact EncounterBox.tsx match!)
\tvar avail_tabs: Array = []
\tfor t_raw in CMD_TABS:
\t\tvar td: Dictionary = t_raw
\t\tvar tid: String = str(td["id"])
\t\tvar found_any: bool = false
\t\tfor c_raw in all_choices:
\t\t\tvar c: Dictionary = c_raw
\t\t\tif str(c.get("command", "HANH_DONG")) == tid:
\t\t\t\tfound_any = true
\t\t\t\tbreak
\t\tif found_any:
\t\t\tavail_tabs.append(td)

\tvar valid_filter: bool = false
\tfor td_v in avail_tabs:
\t\tif str(td_v["id"]) == command_filter:
\t\t\tvalid_filter = true
\t\t\tbreak
\tif not valid_filter:
\t\tcommand_filter = ""

\tvar show_filter_tabs: bool = avail_tabs.size() > 1 and all_choices.size() > 3
\ttabs_row.visible = show_filter_tabs
\tif show_filter_tabs:
\t\tfor t_raw_2 in avail_tabs:
\t\t\tvar td2: Dictionary = t_raw_2
\t\t\tvar tid2: String = str(td2["id"])
\t\t\tvar t_btn := Button.new()
\t\t\tt_btn.focus_mode = Control.FOCUS_NONE
\t\t\tt_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t\t\tt_btn.text = "[%s]" % str(td2["label"])
\t\t\tUiTheme.style_button(t_btn, "active" if command_filter == tid2 else "ghost", 11)
\t\t\tt_btn.pressed.connect(_on_tab_pressed.bind(tid2))
\t\t\ttabs_row.add_child(t_btn)

\t# Show choices IMMEDIATELY (no mandatory tab click first!), filtered only if a tab is active
\tfor ch_raw_2 in all_choices:
\t\tvar ch: Dictionary = ch_raw_2
\t\tvar cmd: String = str(ch.get("command", "HANH_DONG"))
\t\tif command_filter != "" and cmd != command_filter:
\t\t\tcontinue
\t\t_visible_choices.append(ch)
\tif _visible_choices.is_empty():
\t\t_visible_choices = all_choices.duplicate()

\tchoices_box.columns = 1 if _visible_choices.size() <= 1 else (2 if _visible_choices.size() == 2 else 3)

\tfor idx in range(_visible_choices.size()):
\t\tvar ch_d: Dictionary = _visible_choices[idx]
\t\tvar cmd_d: String = str(ch_d.get("command", "HANH_DONG"))
\t\tvar lbl: String = GameState.format_text(str(ch_d.get("label", "Chọn")))
\t\tvar lock_msg: String = _check_choice_locked(ch_d)
\t\tvar btn := Button.new()
\t\tbtn.focus_mode = Control.FOCUS_NONE
\t\tbtn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t\tbtn.alignment = HORIZONTAL_ALIGNMENT_LEFT
\t\tbtn.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\t\tbtn.custom_minimum_size = Vector2(0, 62)
\t\tbtn.text = "[%d] %s\\n%s" % [idx + 1, _cmd_vi(cmd_d), lbl]
\t\tif lock_msg != "":
\t\t\tbtn.text += "\\n" + lock_msg
\t\t\tbtn.disabled = true
\t\tbtn.add_theme_stylebox_override("normal", UiTheme.make_style(Color(0.106, 0.090, 0.078, 0.98), Color(0.918, 0.886, 0.816, 0.45), 2, 12, 9, 0))
\t\tbtn.add_theme_stylebox_override("hover", UiTheme.make_style(Color(0.28, 0.11, 0.09, 0.98), UiTheme.COL_GOLD, 2, 12, 9, 0))
\t\tbtn.add_theme_stylebox_override("pressed", UiTheme.make_style(Color(0.45, 0.12, 0.10, 1.0), UiTheme.COL_GOLD_LIGHT, 2, 12, 9, 0))
\t\tbtn.add_theme_stylebox_override("disabled", UiTheme.make_style(Color(0.082, 0.071, 0.063, 0.65), Color(0.918, 0.886, 0.816, 0.15), 2, 12, 9, 0))
\t\tbtn.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\t\tbtn.add_theme_color_override("font_hover_color", UiTheme.COL_GOLD_LIGHT)
\t\tbtn.add_theme_color_override("font_disabled_color", Color(0.62, 0.58, 0.51, 0.55))
\t\tbtn.add_theme_font_size_override("font_size", 12)
\t\tbtn.pressed.connect(_on_choice_pressed.bind(ch_d))
\t\tchoices_box.add_child(btn)

func _check_choice_locked(ch: Dictionary) -> String:
\tvar req_doc: String = str(ch.get("requiresDoc", ""))
\tif req_doc != "" and not GameState.unlocked_docs.has(req_doc):
\t\treturn str(ch.get("lockedHint", "Cần mở khóa tư liệu liên quan trước."))
\tvar req_sec: String = str(ch.get("requiresSecret", ""))
\tif req_sec != "" and not GameState.found_secrets.has(req_sec):
\t\treturn str(ch.get("lockedHint", "Cần khám phá chi tiết ẩn liên quan trước."))
\tvar req_item: String = str(ch.get("requiresItem", ""))
\tif req_item != "" and not GameState.inventory_ids.has(req_item):
\t\treturn str(ch.get("lockedHint", "Không có vật phẩm cần thiết trong túi vải."))
\treturn ""

func _setup_knock_ui() -> void:
\tspecial_box.visible = true
\tvar row := HBoxContainer.new()
\trow.add_theme_constant_override("separation", 12)
\tspecial_box.add_child(row)

\tknock_status = Label.new()
\tknock_status.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tknock_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tknock_status.add_theme_font_size_override("font_size", 12)
\tknock_status.add_theme_color_override("font_color", UiTheme.COL_MUTED)
\tknock_status.text = "Quan sát các dấu vết cũ trên tường ngõ chợ để tự gõ đúng nhịp."
\trow.add_child(knock_status)

\tknock_dots_row = HBoxContainer.new()
\tknock_dots_row.add_theme_constant_override("separation", 5)
\trow.add_child(knock_dots_row)

\tknock_btn = Button.new()
\tknock_btn.focus_mode = Control.FOCUS_NONE
\tUiTheme.style_button(knock_btn, "primary", 13)
\tknock_btn.pressed.connect(_on_knock_tap)
\trow.add_child(knock_btn)

\tknock_reset_btn = Button.new()
\tknock_reset_btn.focus_mode = Control.FOCUS_NONE
\tknock_reset_btn.text = "Gõ lại"
\tUiTheme.style_button(knock_reset_btn, "ghost", 12)
\tknock_reset_btn.pressed.connect(_on_knock_reset)
\trow.add_child(knock_reset_btn)
\t_refresh_knock_ui()

func _refresh_knock_ui() -> void:
\tvar count: int = knock_intervals.size() + (1 if last_knock_ms >= 0 else 0)
\tif knock_btn != null:
\t\tknock_btn.text = "Gõ lên cửa (%d/6)" % count
\tif knock_reset_btn != null:
\t\tknock_reset_btn.visible = last_knock_ms >= 0
\tif knock_dots_row != null:
\t\t_clear_node(knock_dots_row)
\t\tfor i in range(6):
\t\t\tvar dot := ColorRect.new()
\t\t\tdot.custom_minimum_size = Vector2(10, 10)
\t\t\tdot.color = UiTheme.COL_GOLD_LIGHT if i < count else Color(0.918, 0.886, 0.816, 0.25)
\t\t\tknock_dots_row.add_child(dot)

func _on_knock_reset() -> void:
\tSoundEngine.play_sfx("ui_click")
\tknock_intervals.clear()
\tlast_knock_ms = -1
\tif knock_status != null:
\t\tknock_status.text = "Quan sát các dấu vết cũ trên tường ngõ chợ để tự gõ đúng nhịp."
\t_refresh_knock_ui()

func _on_knock_tap() -> void:
\tvar now_ms: int = Time.get_ticks_msec()
\tSoundEngine.play_sfx("knock_light" if knock_intervals.size() >= 4 else "knock_heavy")
\tif last_knock_ms < 0:
\t\tlast_knock_ms = now_ms
\t\tif knock_status != null:
\t\t\tknock_status.text = "Tiếng thứ 1..."
\t\t_refresh_knock_ui()
\t\treturn
\tvar gap: int = now_ms - last_knock_ms
\tlast_knock_ms = now_ms
\tknock_intervals.append(gap)
\tif knock_intervals.size() >= 5:
\t\tvar res: Dictionary = GameState.evaluate_knock_pattern(knock_intervals)
\t\tif bool(res.get("valid", false)):
\t\t\tSoundEngine.play_sfx("stamp_success")
\t\t\tGameState.unlock_secret("sec_1_8")
\t\t\tGameState.toast_requested.emit("Ám hiệu chuẩn xác! Cánh cửa hé mở.")
\t\t\tknock_intervals.clear()
\t\t\tlast_knock_ms = -1
\t\t\t_render_step("identity", [])
\t\telse:
\t\t\tSoundEngine.play_sfx("door_locked")
\t\t\tif knock_status != null:
\t\t\t\tknock_status.text = str(res.get("reason", "Sai nhịp, hãy thử gõ lại."))
\t\t\tknock_intervals.clear()
\t\t\tlast_knock_ms = -1
\t\t\t_refresh_knock_ui()
\telse:
\t\tif knock_status != null:
\t\t\tknock_status.text = "Đã gõ %d/6 tiếng..." % (knock_intervals.size() + 1)
\t\t_refresh_knock_ui()

func _setup_heartbeat_ui() -> void:
\tspecial_box.visible = true
\trally_elapsed = 0.0
\trally_phase = 0
\trally_active = true

\tvar top := HBoxContainer.new()
\ttop.add_theme_constant_override("separation", 12)
\tspecial_box.add_child(top)

\trally_msg_label = Label.new()
\trally_msg_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\trally_msg_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\trally_msg_label.add_theme_font_size_override("font_size", 14)
\trally_msg_label.add_theme_color_override("font_color", UiTheme.COL_GOLD)
\ttop.add_child(rally_msg_label)

\trally_dot = ColorRect.new()
\trally_dot.custom_minimum_size = Vector2(12, 12)
\trally_dot.color = UiTheme.COL_GOLD
\ttop.add_child(rally_dot)

\trally_badge_label = Label.new()
\trally_badge_label.add_theme_font_size_override("font_size", 12)
\trally_badge_label.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\ttop.add_child(rally_badge_label)

\trally_btn = Button.new()
\trally_btn.focus_mode = Control.FOCUS_NONE
\trally_btn.text = "Rút cờ giương cao!"
\trally_btn.custom_minimum_size = Vector2(220, 40)
\trally_btn.pressed.connect(_on_rally_press)
\tspecial_box.add_child(rally_btn)
\t_refresh_heartbeat_ui()

func _refresh_heartbeat_ui() -> void:
\tif rally_msg_label == null:
\t\treturn
\tmatch rally_phase:
\t\t0: rally_msg_label.text = "Diễn giả chính quyền cũ đang tiến ra bục..."
\t\t1: rally_msg_label.text = "Lính Bảo an đứng dọc hàng rào, mắt quét qua đám đông..."
\t\t2: rally_msg_label.text = "Tiếng trống ngực dồn dập... Hãy kiên nhẫn chờ hiệu lệnh!"
\t\t_: rally_msg_label.text = "TÍN HIỆU! Cờ đỏ sao vàng khổng lồ buông từ ban công, Tiến quân ca vang lên!"
\tif rally_badge_label != null:
\t\trally_badge_label.text = "GIƯƠNG CỜ NGAY!" if rally_phase == 3 else "ĐANG CHỜ..."
\tif rally_btn != null:
\t\tUiTheme.style_button(rally_btn, "primary" if rally_phase == 3 else "default", 14)

func _on_rally_press() -> void:
\trally_active = false
\tif rally_phase < 3:
\t\tSoundEngine.play_sfx("alert")
\t\thide_dialogue()
\t\tGameState.total_defeats += 1
\t\tGameState.game_over_requested.emit({
\t\t\t"title": "Giương cờ sớm trước hiệu lệnh",
\t\t\t"detail": "Bạn rút cờ quá sớm khi đội hình chưa sẵn sàng. Lính Bảo an lập tức ập tới bắt giữ và giải tán khu vực.",
\t\t\t"historicalNote": "Chiều 17/8/1945, thắng lợi cuộc mít tinh tại Nhà hát Lớn đến từ kỷ luật chờ đúng thời điểm Tiến quân ca vang lên.",
\t\t\t"hint": "Hãy giữ chặt cán cờ trong áo, kiên nhẫn chờ lá cờ lớn buông xuống từ ban công.",
\t\t})
\telse:
\t\tSoundEngine.play_sfx("stamp_success")
\t\tGameState.unlock_doc("doc_15")
\t\tGameState.unlock_doc("doc_16")
\t\tGameState.unlock_secret("sec_2_14")
\t\tGameState.unlock_secret("sec_2_15")
\t\tGameState.unlock_secret("sec_2_16")
\t\tGameState.apply_flag_patch({"heartbeatDoneCh2": true})
\t\thide_dialogue()
\t\tGameState.cinematic_requested.emit("rally_17_8")

func _setup_hoist_ui() -> void:
\tspecial_box.visible = true
\thoist_progress = 0
\thoist_bar = ProgressBar.new()
\thoist_bar.max_value = 100.0
\thoist_bar.value = 0.0
\thoist_bar.custom_minimum_size = Vector2(0, 14)
\thoist_bar.show_percentage = false
\tUiTheme.style_progress_bar(hoist_bar, UiTheme.COL_CRIMSON)
\tspecial_box.add_child(hoist_bar)

\tvar row := HBoxContainer.new()
\trow.add_theme_constant_override("separation", 12)
\tspecial_box.add_child(row)

\thoist_lbl = Label.new()
\thoist_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\thoist_lbl.add_theme_font_size_override("font_size", 12)
\thoist_lbl.add_theme_color_override("font_color", UiTheme.COL_MUTED)
\thoist_lbl.text = "Độ cao lá cờ trên cột Phủ Khâm sai: 0%"
\trow.add_child(hoist_lbl)

\tvar b_pull := Button.new()
\tb_pull.focus_mode = Control.FOCUS_NONE
\tb_pull.text = "Kéo dây ròng rọc lên!"
\tUiTheme.style_button(b_pull, "primary", 14)
\tb_pull.pressed.connect(_on_hoist_pull)
\trow.add_child(b_pull)

func _on_hoist_pull() -> void:
\thoist_progress = mini(100, hoist_progress + 25)
\tSoundEngine.play_sfx("pulley", 0.85 + float(hoist_progress) * 0.0045)
\tif hoist_bar != null:
\t\thoist_bar.value = float(hoist_progress)
\tif hoist_lbl != null:
\t\thoist_lbl.text = "Độ cao lá cờ trên cột Phủ Khâm sai: %d%%" % hoist_progress
\tif hoist_progress >= 100:
\t\tSoundEngine.play_sfx("stamp_success")
\t\tGameState.unlock_doc("doc_21")
\t\tGameState.unlock_secret("sec_3_7")
\t\tGameState.unlock_secret("sec_3_8")
\t\tGameState.apply_flag_patch({"raisedFlagPalaceCh3": true})
\t\thide_dialogue()
\t\tGameState.cinematic_requested.emit("hoist_palace")

func _on_choice_pressed(ch: Dictionary) -> void:
\tif ch.has("failReason") and ch["failReason"] is Dictionary:
\t\tSoundEngine.play_sfx("alert")
\t\tvar fr: Dictionary = ch["failReason"]
\t\thide_dialogue()
\t\tGameState.total_defeats += 1
\t\tGameState.game_over_requested.emit(fr)
\t\treturn

\tvar trig_noise: String = str(ch.get("triggersNoiseAlert", ""))
\tif trig_noise != "":
\t\tSoundEngine.play_sfx("alert")
\t\thide_dialogue()
\t\tGameState.noise_alert_requested.emit(GameState.player_pos, trig_noise)
\t\treturn

\tSoundEngine.play_sfx("paper")

\tif ch.has("trustDelta"):
\t\ttrust_score += int(ch.get("trustDelta", 0))

\tif ch.has("unlockDocs") and ch["unlockDocs"] is Array:
\t\tfor d in ch["unlockDocs"]:
\t\t\tGameState.unlock_doc(str(d))
\tif ch.has("unlockSecrets") and ch["unlockSecrets"] is Array:
\t\tfor s in ch["unlockSecrets"]:
\t\t\tGameState.unlock_secret(str(s))
\tif ch.has("grantItems") and ch["grantItems"] is Array:
\t\tfor it in ch["grantItems"]:
\t\t\tGameState.grant_item(str(it))
\tvar consume: String = str(ch.get("consumeItem", ""))
\tif consume != "":
\t\tGameState.consume_item(consume)

\tvar ch_id: String = str(ch.get("id", ""))
\tif ch_id == "take_pack":
\t\tGameState.leaflets_remaining = 6
\telif ch_id == "extra_take":
\t\tGameState.leaflets_remaining = maxi(GameState.leaflets_remaining, 5)
\telif ch_id == "sq_sabotage_act":
\t\tGameState.leaflets_remaining = GameState.leaflets_remaining + 1
\telif ch_id == "sq_food_share":
\t\tGameState.leaflets_remaining = GameState.leaflets_remaining + 2

\tif ch.has("setFlags") and ch["setFlags"] is Dictionary:
\t\tGameState.apply_flag_patch(ch["setFlags"])

\tif ch.has("setNpcMood") and ch["setNpcMood"] is Dictionary:
\t\tvar moods: Dictionary = ch["setNpcMood"]
\t\tfor mk in moods.keys():
\t\t\tGameState.set_npc_mood(str(mk), str(moods[mk]))

\tif ch_id == "report_done":
\t\tvar posted_raw: Variant = GameState.flags.get("postedWalls", [])
\t\tvar posted: Array = posted_raw if posted_raw is Array else []
\t\tif posted.size() >= 5:
\t\t\tSoundEngine.play_sfx("stamp_success")
\t\t\tGameState.apply_flag_patch({"printerUnlockedCh1": true})
\t\t\tGameState.unlock_doc("doc_08")
\t\t\tGameState.toast_requested.emit("Bác thợ in gật đầu: \\"Phát xít sắp quỳ gối rồi! Cửa Về cơ sở sang Chương 2 đã mở!\\"")
\t\telse:
\t\t\tSoundEngine.play_sfx("door_locked")
\t\t\tGameState.toast_requested.emit("Bác thợ in lắc đầu: \\"Mới dán %d/5 chỗ. Quay lại Phố cũ dán đủ 5 chỗ rồi hãy về báo cáo!\\"" % posted.size())

\tvar enc_id: String = str(current_encounter.get("id", ""))
\tvar reunions: Array = ["enc_bd_bacthoca", "enc_bd_baba", "enc_bd_student", "enc_bd_beggar", "enc_bd_child"]
\tif reunions.has(enc_id) and bool(ch.get("completeEncounter", false)):
\t\tGameState.apply_flag_patch({"talkedBaDinhReunions": [enc_id]})

\tif enc_id == "enc_ch1_save_gac" or ch_id.begins_with("save_"):
\t\tGameState.save_game(1)

\tvar res_raw: Variant = ch.get("resultLines", [])
\tvar res_lines: Array = res_raw if res_raw is Array else []
\tvar next_id: String = str(ch.get("nextStepId", ""))

\tif next_id != "" and not bool(ch.get("completeEncounter", false)):
\t\tcommand_filter = ""
\t\t_render_step(next_id, [])
\t\treturn

\tif bool(ch.get("completeEncounter", false)):
\t\tif bool(current_encounter.get("isPersuasion", false)):
\t\t\tvar req_t: int = int(current_encounter.get("requiredTrust", 5))
\t\t\tvar flag_key: String = str(current_encounter.get("trustSuccessFlag", ""))
\t\t\tvar passed: bool = trust_score >= req_t
\t\t\tSoundEngine.play_sfx("stamp_success" if passed else "door_locked")
\t\t\tif passed and flag_key != "":
\t\t\t\tGameState.apply_flag_patch({flag_key: true})
\t\t\tif enc_id == "enc_ch2_factory":
\t\t\t\tGameState.set_npc_mood("xm_bacthoca", "determined" if passed else "fear")
\t\t\telif enc_id == "enc_ch2_market":
\t\t\t\tGameState.set_npc_mood("ch_baba", "calm" if passed else "fear")
\t\t\telif enc_id == "enc_ch2_school":
\t\t\t\tGameState.set_npc_mood("th_student", "determined" if passed else "fear")
\t\t\tvar p_raw: Variant = current_encounter.get("trustSuccessLines" if passed else "trustFailLines", [])
\t\t\tvar p_lines: Array = p_raw if p_raw is Array else []
\t\t\tpending_close = true
\t\t\t_render_step(current_step_id, p_lines if not p_lines.is_empty() else ["Đã thuyết phục thành công!" if passed else "Cần thêm lý lẽ thuyết phục hơn."])
\t\t\treturn
\t\tif not res_lines.is_empty():
\t\t\tpending_close = true
\t\t\t_render_step(current_step_id, res_lines)
\t\t\treturn
\t\thide_dialogue()
\t\treturn

\tif not res_lines.is_empty():
\t\tcommand_filter = ""
\t\t_render_step(current_step_id, res_lines)
`;
}

export function buildHudUiGd(): string {
  return `extends CanvasLayer

signal skip_map_pressed
signal interact_pressed
signal return_title_pressed
signal route_map_pressed
signal pause_toggled(paused: bool)
signal modal_closed
signal heartbeat_won
signal heartbeat_failed(reason: Dictionary)
signal touch_input_changed(vec: Vector2, breath_held: bool)
signal save_loaded

const UiTheme = preload("res://scripts/ui_theme.gd")

var chapter_label: Label
var room_label: Label
var ch1_stats_row: Label
var obj_panel: PanelContainer
var objectives_box: VBoxContainer
var hud_chrome: Array = []
var stance_bar_panel: PanelContainer
var stance_label: Label
var noise_pct_label: Label
var noise_bar: ProgressBar
var breath_label: Label
var paste_panel: PanelContainer
var paste_label: Label
var paste_bar: ProgressBar
var prompt_btn: Button
var toast_panel: PanelContainer
var toast_label: Label
var toast_timer: float = 0.0
var encounter_open: bool = false
var _last_noise_zone: int = -1

var modal_backdrop: ColorRect
var modal_panel: PanelContainer
var modal_title: Label
var modal_content: VBoxContainer
var current_modal: String = ""
var archive_tab: String = "docs"
var archive_chapter: int = 0
var _obj_done_timers: Dictionary = {}
var _obj_done_labels: Dictionary = {}
var _detection_ratio: float = 0.0
var _silent_hide: bool = false
var detection_flash: ColorRect = null
var minimap_wrap: Control = null
var minimap_canvas: Control = null
var _minimap_data: Dictionary = {}

# DOORS-style Heartbeat Rhythm Minigame state
var hb_layer: CanvasLayer = null
var hb_canvas: Control = null
var hb_active: bool = false
var hb_phase: float = 0.0
var hb_hits: int = 0
var hb_timer: float = 0.0
var hb_spawn_accum: float = 0.0
var hb_beats: Array = []
var hb_spotter: String = "Lính tuần"
var hb_feedback: String = "none"
var hb_feedback_timer: float = 0.0
const HB_REQUIRED_HITS: int = 4
const HB_HIT_WINDOW: float = 0.22
const HB_MAX_TIME: float = 11.5

# Virtual Joystick & Touch controls (shown when GameState.touch_controls_enabled == true)
var touch_wrap: Control = null
var joy_pad: Control = null
var joy_vec: Vector2 = Vector2.ZERO
var joy_dragging: bool = false
var touch_breath_btn: Button = null
var touch_interact_btn: Button = null
var touch_breath_held: bool = false
var _last_prompt_text: String = ""

func _ready() -> void:
\tlayer = 15
\t_build_ui()
\tGameState.state_changed.connect(refresh)
\tGameState.toast_requested.connect(show_toast)
\trefresh()

func _build_ui() -> void:
\t# Top-left Location Stamp (compact, matching HudOverlay.tsx)
\tvar tl := PanelContainer.new()
\ttl.position = Vector2(16, 16)
\ttl.add_theme_stylebox_override("panel", UiTheme.make_style(Color(0.043, 0.039, 0.035, 0.90), Color(0.918, 0.886, 0.816, 0.25), 1, 14, 10, 0))
\tadd_child(tl)
\thud_chrome.append(tl)
\tvar tlv := VBoxContainer.new()
\ttlv.add_theme_constant_override("separation", 2)
\ttl.add_child(tlv)
\tchapter_label = Label.new()
\tchapter_label.add_theme_font_size_override("font_size", 11)
\tchapter_label.add_theme_color_override("font_color", UiTheme.COL_GOLD)
\ttlv.add_child(chapter_label)
\troom_label = Label.new()
\troom_label.add_theme_font_size_override("font_size", 16)
\troom_label.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\ttlv.add_child(room_label)
\tch1_stats_row = Label.new()
\tch1_stats_row.add_theme_font_size_override("font_size", 11)
\tch1_stats_row.add_theme_color_override("font_color", UiTheme.COL_MUTED)
\ttlv.add_child(ch1_stats_row)

\t# Top-right column: Utility buttons + NHIỆM VỤ directly underneath (matching HudOverlay.tsx)
\tvar tr_col := VBoxContainer.new()
\ttr_col.anchor_left = 1.0
\ttr_col.anchor_right = 1.0
\ttr_col.offset_left = -560
\ttr_col.offset_right = -16
\ttr_col.offset_top = 16
\ttr_col.add_theme_constant_override("separation", 8)
\ttr_col.mouse_filter = Control.MOUSE_FILTER_IGNORE
\tadd_child(tr_col)
\thud_chrome.append(tr_col)

\tvar tr := HBoxContainer.new()
\ttr.alignment = BoxContainer.ALIGNMENT_END
\ttr.add_theme_constant_override("separation", 6)
\ttr_col.add_child(tr)

\tvar b_route := Button.new()
\tb_route.focus_mode = Control.FOCUS_NONE
\tb_route.text = "Lộ trình [M]"
\tUiTheme.style_button(b_route, "default", 12)
\tb_route.pressed.connect(_on_route_pressed)
\ttr.add_child(b_route)

\tvar b_audio := Button.new()
\tb_audio.focus_mode = Control.FOCUS_NONE
\tb_audio.text = "Âm thanh"
\tUiTheme.style_button(b_audio, "default", 12)
\tb_audio.pressed.connect(open_settings)
\ttr.add_child(b_audio)

\tvar b_skip := Button.new()
\tb_skip.focus_mode = Control.FOCUS_NONE
\tb_skip.text = "Qua map"
\tUiTheme.style_button(b_skip, "gold", 12)
\tb_skip.pressed.connect(_on_skip_pressed)
\ttr.add_child(b_skip)

\tvar b_pause := Button.new()
\tb_pause.focus_mode = Control.FOCUS_NONE
\tb_pause.text = "Tạm dừng [Esc]"
\tUiTheme.style_button(b_pause, "default", 12)
\tb_pause.pressed.connect(open_pause)
\ttr.add_child(b_pause)

\t# Crimson edge flash during flashlight illumination
\tdetection_flash = ColorRect.new()
\tdetection_flash.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\tdetection_flash.mouse_filter = Control.MOUSE_FILTER_IGNORE
\tdetection_flash.color = Color(0.839, 0.204, 0.165, 0.0)
\tdetection_flash.visible = false
\tadd_child(detection_flash)

\t# Circular Fog-of-War Minimap (bottom-right)
\tminimap_wrap = Control.new()
\tminimap_wrap.anchor_left = 1.0
\tminimap_wrap.anchor_right = 1.0
\tminimap_wrap.anchor_top = 1.0
\tminimap_wrap.anchor_bottom = 1.0
\tminimap_wrap.offset_left = -140
\tminimap_wrap.offset_right = -16
\tminimap_wrap.offset_top = -140
\tminimap_wrap.offset_bottom = -16
\tminimap_wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
\tadd_child(minimap_wrap)
\thud_chrome.append(minimap_wrap)

\tminimap_canvas = Control.new()
\tminimap_canvas.size = Vector2(124, 124)
\tminimap_canvas.mouse_filter = Control.MOUSE_FILTER_IGNORE
\tminimap_canvas.draw.connect(_draw_minimap)
\tminimap_wrap.add_child(minimap_canvas)

\t# Objectives card aligned right directly beneath the utility buttons
\tvar obj_align := HBoxContainer.new()
\tobj_align.alignment = BoxContainer.ALIGNMENT_END
\tobj_align.mouse_filter = Control.MOUSE_FILTER_IGNORE
\ttr_col.add_child(obj_align)

\tobj_panel = PanelContainer.new()
\tobj_panel.custom_minimum_size = Vector2(360, 0)
\tobj_panel.add_theme_stylebox_override("panel", UiTheme.make_style(Color(0.043, 0.039, 0.035, 0.85), Color(0.918, 0.886, 0.816, 0.20), 1, 14, 10, 0))
\tobj_align.add_child(obj_panel)
\tobjectives_box = VBoxContainer.new()
\tobjectives_box.add_theme_constant_override("separation", 4)
\tobj_panel.add_child(objectives_box)

\t# Bottom-left single compact horizontal stance/noise strip (always visible during gameplay!)
\tstance_bar_panel = PanelContainer.new()
\tstance_bar_panel.anchor_top = 1.0
\tstance_bar_panel.anchor_bottom = 1.0
\tstance_bar_panel.offset_left = 16
\tstance_bar_panel.offset_top = -50
\tstance_bar_panel.offset_right = 500
\tstance_bar_panel.offset_bottom = -16
\tstance_bar_panel.add_theme_stylebox_override("panel", UiTheme.make_style(Color(0.043, 0.039, 0.035, 0.90), Color(0.918, 0.886, 0.816, 0.25), 1, 12, 6, 0))
\tadd_child(stance_bar_panel)
\thud_chrome.append(stance_bar_panel)

\tvar blh := HBoxContainer.new()
\tblh.add_theme_constant_override("separation", 10)
\tstance_bar_panel.add_child(blh)

\tstance_label = Label.new()
\tstance_label.add_theme_font_size_override("font_size", 11)
\tstance_label.add_theme_color_override("font_color", Color(0.918, 0.886, 0.816, 0.85))
\tstance_label.text = "Đi bộ · [Shift]/[Ctrl]/[Q]"
\tblh.add_child(stance_label)

\tvar bar_sep := Label.new()
\tbar_sep.text = "|"
\tbar_sep.add_theme_font_size_override("font_size", 11)
\tbar_sep.add_theme_color_override("font_color", Color(0.918, 0.886, 0.816, 0.25))
\tblh.add_child(bar_sep)

\tnoise_pct_label = Label.new()
\tnoise_pct_label.add_theme_font_size_override("font_size", 11)
\tnoise_pct_label.add_theme_color_override("font_color", UiTheme.COL_OK)
\tnoise_pct_label.text = "Âm lượng 0%"
\tblh.add_child(noise_pct_label)

\tvar noise_wrap := Control.new()
\tnoise_wrap.custom_minimum_size = Vector2(96, 8)
\tnoise_wrap.size_flags_vertical = Control.SIZE_SHRINK_CENTER
\tblh.add_child(noise_wrap)
\tnoise_bar = ProgressBar.new()
\tnoise_bar.size = Vector2(96, 8)
\tnoise_bar.max_value = 100
\tnoise_bar.show_percentage = false
\tUiTheme.style_progress_bar(noise_bar, UiTheme.COL_OK, Color(0.122, 0.110, 0.094, 1.0), Color(0.918, 0.886, 0.816, 0.15))
\tnoise_wrap.add_child(noise_bar)
\tvar tick := ColorRect.new()
\ttick.color = Color(0.918, 0.886, 0.816, 0.85)
\ttick.position = Vector2(96.0 * 0.68, 0)
\ttick.size = Vector2(2, 8)
\tnoise_wrap.add_child(tick)

\tbreath_label = Label.new()
\tbreath_label.add_theme_font_size_override("font_size", 11)
\tbreath_label.add_theme_color_override("font_color", UiTheme.COL_CRIMSON_LIGHT)
\tbreath_label.visible = false
\tblh.add_child(breath_label)

\t# Bottom-center Poster Pasting Progress
\tpaste_panel = PanelContainer.new()
\tpaste_panel.anchor_left = 0.5
\tpaste_panel.anchor_right = 0.5
\tpaste_panel.anchor_top = 1.0
\tpaste_panel.anchor_bottom = 1.0
\tpaste_panel.offset_left = -150
\tpaste_panel.offset_right = 150
\tpaste_panel.offset_top = -132
\tpaste_panel.offset_bottom = -80
\tpaste_panel.add_theme_stylebox_override("panel", UiTheme.make_style(UiTheme.COL_INK, UiTheme.COL_GOLD, 1, 14, 8, 0))
\tpaste_panel.visible = false
\tadd_child(paste_panel)
\tvar pv := VBoxContainer.new()
\tpv.add_theme_constant_override("separation", 5)
\tpaste_panel.add_child(pv)
\tpaste_label = Label.new()
\tpaste_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
\tpaste_label.add_theme_font_size_override("font_size", 12)
\tpaste_label.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\tpv.add_child(paste_label)
\tpaste_bar = ProgressBar.new()
\tpaste_bar.max_value = 1.0
\tpaste_bar.custom_minimum_size = Vector2(0, 8)
\tpaste_bar.show_percentage = false
\tUiTheme.style_progress_bar(paste_bar, UiTheme.COL_CRIMSON)
\tpv.add_child(paste_bar)

\t# Bottom-center Interact Prompt Button (FOCUS_NONE so Space/Enter never steals input!)
\tprompt_btn = Button.new()
\tprompt_btn.focus_mode = Control.FOCUS_NONE
\tprompt_btn.anchor_left = 0.5
\tprompt_btn.anchor_right = 0.5
\tprompt_btn.anchor_top = 1.0
\tprompt_btn.anchor_bottom = 1.0
\tprompt_btn.offset_left = -190
\tprompt_btn.offset_right = 190
\tprompt_btn.offset_top = -54
\tprompt_btn.offset_bottom = -16
\tUiTheme.style_button(prompt_btn, "gold", 13)
\tprompt_btn.visible = false
\tprompt_btn.pressed.connect(_on_interact_pressed)
\tadd_child(prompt_btn)

\t# Virtual Joystick & Touch Action Buttons (Mobile mode matching HudOverlay.tsx)
\ttouch_wrap = Control.new()
\ttouch_wrap.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\ttouch_wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
\ttouch_wrap.visible = false
\tadd_child(touch_wrap)
\thud_chrome.append(touch_wrap)

\tjoy_pad = Control.new()
\tjoy_pad.anchor_top = 1.0
\tjoy_pad.anchor_bottom = 1.0
\tjoy_pad.offset_left = 20
\tjoy_pad.offset_right = 136
\tjoy_pad.offset_top = -172
\tjoy_pad.offset_bottom = -56
\tjoy_pad.mouse_filter = Control.MOUSE_FILTER_STOP
\tjoy_pad.draw.connect(_draw_joystick)
\tjoy_pad.gui_input.connect(_on_joystick_input)
\ttouch_wrap.add_child(joy_pad)

\tvar t_btns := VBoxContainer.new()
\tt_btns.anchor_left = 1.0
\tt_btns.anchor_right = 1.0
\tt_btns.anchor_top = 1.0
\tt_btns.anchor_bottom = 1.0
\tt_btns.offset_left = -126
\tt_btns.offset_right = -20
\tt_btns.offset_top = -168
\tt_btns.offset_bottom = -56
\tt_btns.add_theme_constant_override("separation", 10)
\tt_btns.alignment = BoxContainer.ALIGNMENT_END
\ttouch_wrap.add_child(t_btns)

\ttouch_breath_btn = Button.new()
\ttouch_breath_btn.focus_mode = Control.FOCUS_NONE
\ttouch_breath_btn.custom_minimum_size = Vector2(98, 44)
\ttouch_breath_btn.text = "Im lặng"
\tUiTheme.style_button(touch_breath_btn, "default", 13)
\ttouch_breath_btn.button_down.connect(_on_touch_breath_down)
\ttouch_breath_btn.button_up.connect(_on_touch_breath_up)
\tt_btns.add_child(touch_breath_btn)

\ttouch_interact_btn = Button.new()
\ttouch_interact_btn.focus_mode = Control.FOCUS_NONE
\ttouch_interact_btn.custom_minimum_size = Vector2(98, 48)
\ttouch_interact_btn.text = "Chạm"
\tUiTheme.style_button(touch_interact_btn, "primary", 14)
\ttouch_interact_btn.disabled = true
\ttouch_interact_btn.pressed.connect(_on_interact_pressed)
\tt_btns.add_child(touch_interact_btn)

\t# Toast banner
\ttoast_panel = PanelContainer.new()
\ttoast_panel.anchor_left = 0.5
\ttoast_panel.anchor_right = 0.5
\ttoast_panel.anchor_top = 1.0
\ttoast_panel.anchor_bottom = 1.0
\ttoast_panel.offset_left = -260
\ttoast_panel.offset_right = 260
\ttoast_panel.offset_top = -114
\ttoast_panel.offset_bottom = -70
\ttoast_panel.add_theme_stylebox_override("panel", UiTheme.make_style(Color(0.043, 0.039, 0.035, 0.94), Color(0.831, 0.608, 0.259, 0.65), 1, 14, 8, 0))
\ttoast_panel.visible = false
\tadd_child(toast_panel)
\ttoast_label = Label.new()
\ttoast_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
\ttoast_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\ttoast_label.add_theme_font_size_override("font_size", 12)
\ttoast_label.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\ttoast_panel.add_child(toast_label)

\t# Shared Modal Overlay
\tmodal_backdrop = ColorRect.new()
\tmodal_backdrop.color = Color(0, 0, 0, 0.80)
\tmodal_backdrop.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\tmodal_backdrop.visible = false
\tadd_child(modal_backdrop)

\tmodal_panel = PanelContainer.new()
\tmodal_panel.anchor_left = 0.14
\tmodal_panel.anchor_right = 0.86
\tmodal_panel.anchor_top = 0.10
\tmodal_panel.anchor_bottom = 0.90
\tmodal_panel.add_theme_stylebox_override("panel", UiTheme.make_style(Color(0.060, 0.052, 0.046, 0.98), UiTheme.COL_GOLD, 1, 22, 18, 2))
\tmodal_panel.visible = false
\tadd_child(modal_panel)

\tvar mv := VBoxContainer.new()
\tmv.add_theme_constant_override("separation", 12)
\tmodal_panel.add_child(mv)
\tvar mh := HBoxContainer.new()
\tmv.add_child(mh)
\tmodal_title = Label.new()
\tmodal_title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tmodal_title.add_theme_font_size_override("font_size", 20)
\tmodal_title.add_theme_color_override("font_color", UiTheme.COL_GOLD_LIGHT)
\tmh.add_child(modal_title)
\tvar m_close := Button.new()
\tm_close.focus_mode = Control.FOCUS_NONE
\tm_close.text = "Đóng [Esc]"
\tUiTheme.style_button(m_close, "ghost", 12)
\tm_close.pressed.connect(close_modal)
\tmh.add_child(m_close)

\tvar m_scroll := ScrollContainer.new()
\tm_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
\tmv.add_child(m_scroll)
\tmodal_content = VBoxContainer.new()
\tmodal_content.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tmodal_content.add_theme_constant_override("separation", 8)
\tm_scroll.add_child(modal_content)

\t# DOORS-style Heartbeat Rhythm Minigame layer (dark crimson vignette + converging golden half-hearts)
\thb_layer = CanvasLayer.new()
\thb_layer.layer = 50
\thb_layer.visible = false
\tadd_child(hb_layer)

\thb_canvas = Control.new()
\thb_canvas.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\thb_canvas.mouse_filter = Control.MOUSE_FILTER_STOP
\thb_canvas.draw.connect(_draw_heartbeat)
\thb_canvas.gui_input.connect(_on_hb_gui_input)
\thb_layer.add_child(hb_canvas)

func _process(delta: float) -> void:
\tif toast_timer > 0.0:
\t\ttoast_timer -= delta
\t\tif toast_timer <= 0.0:
\t\t\ttoast_panel.visible = false
\tvar expired_keys: Array = []
\tfor k in _obj_done_timers.keys():
\t\tvar nv: float = float(_obj_done_timers[k]) + delta
\t\t_obj_done_timers[k] = nv
\t\tif nv >= 1.45:
\t\t\texpired_keys.append(k)
\tif not expired_keys.is_empty():
\t\tfor ek in expired_keys:
\t\t\t_obj_done_timers.erase(ek)
\t\t_rebuild_objectives_ui()
\telif not _obj_done_timers.is_empty():
\t\t_rebuild_objectives_ui()
\tif detection_flash != null:
\t\tif _detection_ratio > 0.02 and not encounter_open and not hb_active:
\t\t\tdetection_flash.visible = true
\t\t\tdetection_flash.color = Color(0.839, 0.204, 0.165, clampf(_detection_ratio * 0.28, 0.04, 0.28))
\t\telse:
\t\t\tdetection_flash.visible = false
\tif hb_active:
\t\t_step_heartbeat(delta)

func _clear_node(node: Node) -> void:
\tfor c in node.get_children():
\t\tnode.remove_child(c)
\t\tc.queue_free()

func set_chrome_visible(show_chrome: bool) -> void:
\tfor item in hud_chrome:
\t\tif is_instance_valid(item):
\t\t\titem.visible = show_chrome
\tif show_chrome:
\t\t_apply_encounter_open_state()

func set_encounter_open(is_enc: bool) -> void:
\tencounter_open = is_enc
\t_apply_encounter_open_state()

func _room_has_guards() -> bool:
\tvar r: Dictionary = GameState.get_room(GameState.room_id)
\tvar guards_raw: Variant = r.get("guards", [])
\treturn (guards_raw is Array) and (not guards_raw.is_empty())

func _apply_encounter_open_state() -> void:
\tif obj_panel != null:
\t\tvar has_vis_obj: bool = false
\t\tfor o in GameState.get_active_objectives():
\t\t\tvar oid: String = str(o.get("id", ""))
\t\t\tif (not bool(o.get("done", false))) or _obj_done_timers.has(oid):
\t\t\t\thas_vis_obj = true
\t\t\t\tbreak
\t\tobj_panel.visible = (not encounter_open) and (has_vis_obj or not _obj_done_timers.is_empty())
\tif stance_bar_panel != null:
\t\tstance_bar_panel.visible = (not encounter_open) and (not GameState.touch_controls_enabled)
\tif minimap_wrap != null:
\t\tminimap_wrap.visible = (not encounter_open) and (not GameState.touch_controls_enabled)
\tif touch_wrap != null:
\t\ttouch_wrap.visible = (not encounter_open) and GameState.touch_controls_enabled
\tif touch_breath_btn != null:
\t\tvar r_cur: Dictionary = GameState.get_room(GameState.room_id)
\t\ttouch_breath_btn.visible = bool(r_cur.get("isNight", true)) and _room_has_guards()
\tif encounter_open:
\t\tprompt_btn.visible = false
\t\ttoast_panel.visible = false
\t\tif joy_dragging or joy_vec != Vector2.ZERO or touch_breath_held:
\t\t\tjoy_dragging = false
\t\t\tjoy_vec = Vector2.ZERO
\t\t\ttouch_breath_held = false
\t\t\ttouch_input_changed.emit(Vector2.ZERO, false)
\t\t\tif joy_pad != null:
\t\t\t\tjoy_pad.queue_redraw()

func is_modal_open() -> bool:
\treturn current_modal != ""

func close_modal() -> void:
\tvar was_pause: bool = (current_modal == "pause")
\tvar had_modal: bool = (current_modal != "")
\tcurrent_modal = ""
\tmodal_backdrop.visible = false
\tmodal_panel.visible = false
\tif was_pause:
\t\tpause_toggled.emit(false)
\tif had_modal:
\t\tSoundEngine.play_sfx("modal_close")
\t\tmodal_closed.emit()

func refresh() -> void:
\tvar r: Dictionary = GameState.get_room(GameState.room_id)
\tvar roam_tag: String = " · Dạo Phố Tự Do" if GameState.free_roam_mode else ""
\tchapter_label.text = "CHƯƠNG %d · %s%s" % [GameState.chapter, str(r.get("dateLabel", "")), roam_tag]
\troom_label.text = str(r.get("title", GameState.room_id))

\t# Show caught stats across ALL chapters + leaflets when taken in Ch1
\tvar show_stats: bool = true
\tch1_stats_row.visible = show_stats
\tvar parts := PackedStringArray()
\tif GameState.has_flag("tookLeafletsCh1"):
\t\tparts.append("Truyền đơn: %d" % GameState.leaflets_remaining)
\tparts.append("Lộ bóng: %d/3" % GameState.caught_count)
\tch1_stats_row.text = "  ·  ".join(parts)

\tfor obj in GameState.get_active_objectives():
\t\tvar oid: String = str(obj.get("id", ""))
\t\tvar done: bool = bool(obj.get("done", false))
\t\tif done:
\t\t\tif not _obj_done_timers.has(oid) and not _obj_done_labels.has(oid):
\t\t\t\t_obj_done_timers[oid] = 0.0
\t\t\t\t_obj_done_labels[oid] = str(obj.get("label", ""))
\t\telse:
\t\t\t_obj_done_timers.erase(oid)
\t\t\t_obj_done_labels.erase(oid)
\t_rebuild_objectives_ui()

func _rebuild_objectives_ui() -> void:
\t_clear_node(objectives_box)
\tvar hdr := Label.new()
\thdr.text = "NHIỆM VỤ"
\thdr.add_theme_font_size_override("font_size", 10)
\thdr.add_theme_color_override("font_color", UiTheme.COL_MUTED)
\tobjectives_box.add_child(hdr)
\tfor obj in GameState.get_active_objectives():
\t\tvar oid: String = str(obj.get("id", ""))
\t\tvar done: bool = bool(obj.get("done", false))
\t\tif done and not _obj_done_timers.has(oid):
\t\t\tcontinue
\t\tvar row := HBoxContainer.new()
\t\trow.add_theme_constant_override("separation", 10)
\t\tif done:
\t\t\tvar dt: float = float(_obj_done_timers.get(oid, 0.0))
\t\t\tvar fade: float = clampf(1.0 - maxf(0.0, dt - 0.55) / 0.90, 0.0, 1.0)
\t\t\trow.modulate = Color(1.0, 1.0, 1.0, fade)
\t\tobjectives_box.add_child(row)
\t\tvar l := Label.new()
\t\tl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t\tl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\t\tvar base_txt: String = str(obj.get("label", ""))
\t\tvar is_mand: bool = bool(obj.get("mandatory", false))
\t\tvar open_txt: String = ("[Bắt buộc] " + base_txt) if is_mand else base_txt
\t\tl.text = ("— " + base_txt + " —") if done else open_txt
\t\tl.add_theme_font_size_override("font_size", 12)
\t\tl.add_theme_color_override("font_color", UiTheme.COL_GOLD if done else UiTheme.COL_PAPER)
\t\trow.add_child(l)
\t\tvar status_l := Label.new()
\t\tstatus_l.text = "✓ Xong" if done else str(obj.get("progress", ""))
\t\tstatus_l.add_theme_font_size_override("font_size", 11)
\t\tstatus_l.add_theme_color_override("font_color", UiTheme.COL_GOLD)
\t\trow.add_child(status_l)
\t_apply_encounter_open_state()

func update_minimap(data: Dictionary) -> void:
\t_minimap_data = data
\tif minimap_canvas != null:
\t\tminimap_canvas.queue_redraw()

func set_detection_state(ratio: float, silent: bool) -> void:
\t_detection_ratio = clampf(ratio, 0.0, 1.0)
\t_silent_hide = silent
\t_apply_encounter_open_state()

func _draw_minimap() -> void:
\tif minimap_canvas == null:
\t\treturn
\tvar sz: float = 124.0
\tvar rad: float = 58.0
\tvar c := Vector2(sz * 0.5, sz * 0.5)
\tminimap_canvas.draw_circle(c, rad + 2.0, Color(0.024, 0.020, 0.020, 0.96))
\tminimap_canvas.draw_arc(c, rad + 2.0, 0.0, TAU, 48, Color(0.831, 0.608, 0.259, 0.65), 1.5)
\tif _minimap_data.is_empty():
\t\treturn
\tvar ppos_v: Variant = _minimap_data.get("player", Vector2.ZERO)
\tvar ppos: Vector2 = ppos_v if ppos_v is Vector2 else Vector2.ZERO
\tvar facing_v: Variant = _minimap_data.get("facing", Vector2(0, 1))
\tvar facing: Vector2 = facing_v if facing_v is Vector2 else Vector2(0, 1)
\tvar sight_world_r: float = float(_minimap_data.get("sight_r", 260.0))
\tvar is_night_mm: bool = bool(_minimap_data.get("is_night", true))
\tvar mm_scale: float = 0.145
\tvar live_r: float = minf(rad - 2.0, sight_world_r * mm_scale)
\t# Live-only sight circle (outside stays pitch black immediately upon leaving!)
\tminimap_canvas.draw_circle(c, live_r, Color(0.14, 0.12, 0.10, 0.96) if is_night_mm else Color(0.30, 0.26, 0.20, 0.96))
\tvar waters_v: Variant = _minimap_data.get("waters", [])
\tif waters_v is Array:
\t\tfor wr_v in waters_v:
\t\t\tif wr_v is Rect2:
\t\t\t\tvar wr: Rect2 = wr_v
\t\t\t\tvar wc_w: Vector2 = wr.get_center()
\t\t\t\tif wc_w.distance_to(ppos) <= sight_world_r + maxf(wr.size.x, wr.size.y) * 0.5:
\t\t\t\t\tvar wrx: float = c.x + (wr.position.x - ppos.x) * mm_scale
\t\t\t\t\tvar wry: float = c.y + (wr.position.y - ppos.y) * mm_scale
\t\t\t\t\tvar wrc := Vector2(wrx + wr.size.x * mm_scale * 0.5, wry + wr.size.y * mm_scale * 0.5)
\t\t\t\t\tif wrc.distance_to(c) <= live_r + 6.0:
\t\t\t\t\t\tminimap_canvas.draw_rect(Rect2(wrx, wry, maxf(2.0, wr.size.x * mm_scale), maxf(2.0, wr.size.y * mm_scale)), Color(0.18, 0.36, 0.48, 0.85), true)
\tvar walls_v: Variant = _minimap_data.get("walls", [])
\tif walls_v is Array:
\t\tfor w_v in walls_v:
\t\t\tif w_v is Rect2:
\t\t\t\tvar w: Rect2 = w_v
\t\t\t\tvar wc: Vector2 = w.get_center()
\t\t\t\tif wc.distance_to(ppos) <= sight_world_r + maxf(w.size.x, w.size.y) * 0.5:
\t\t\t\t\tvar rx: float = c.x + (w.position.x - ppos.x) * mm_scale
\t\t\t\t\tvar ry: float = c.y + (w.position.y - ppos.y) * mm_scale
\t\t\t\t\tvar rw_s: float = maxf(2.0, w.size.x * mm_scale)
\t\t\t\t\tvar rh_s: float = maxf(2.0, w.size.y * mm_scale)
\t\t\t\t\tvar mpw := Vector2(rx + rw_s * 0.5, ry + rh_s * 0.5)
\t\t\t\t\tif mpw.distance_to(c) <= live_r + 4.0:
\t\t\t\t\t\tminimap_canvas.draw_rect(Rect2(rx, ry, rw_s, rh_s), Color(0.55, 0.49, 0.42, 0.92), true)
\tvar distracts_v: Variant = _minimap_data.get("distracts", [])
\tif distracts_v is Array:
\t\tfor dpos_v in distracts_v:
\t\t\tif dpos_v is Vector2 and dpos_v.distance_to(ppos) <= sight_world_r:
\t\t\t\tvar mpd := Vector2(c.x + (dpos_v.x - ppos.x) * mm_scale, c.y + (dpos_v.y - ppos.y) * mm_scale)
\t\t\t\tif mpd.distance_to(c) <= live_r:
\t\t\t\t\tminimap_canvas.draw_circle(mpd, 2.2, Color(0.75, 0.80, 0.84, 0.90))
\tvar guards_v: Variant = _minimap_data.get("guards", [])
\tif guards_v is Array:
\t\tfor gpos_v in guards_v:
\t\t\tif gpos_v is Vector2 and gpos_v.distance_to(ppos) <= sight_world_r:
\t\t\t\tvar mpg := Vector2(c.x + (gpos_v.x - ppos.x) * mm_scale, c.y + (gpos_v.y - ppos.y) * mm_scale)
\t\t\t\tif mpg.distance_to(c) <= live_r:
\t\t\t\t\tminimap_canvas.draw_circle(mpg, 2.8, UiTheme.COL_CRIMSON_LIGHT)
\t# Secret cipher door ping when solved
\tvar secret_v: Variant = _minimap_data.get("secret_ping", Vector2(-1, -1))
\tif secret_v is Vector2 and secret_v.x >= 0.0:
\t\tvar mps := Vector2(c.x + (secret_v.x - ppos.x) * mm_scale, c.y + (secret_v.y - ppos.y) * mm_scale)
\t\tif mps.distance_to(c) > rad - 6.0:
\t\t\tmps = c + (mps - c).normalized() * (rad - 6.0)
\t\tminimap_canvas.draw_arc(mps, 4.5 + sin(Time.get_ticks_msec() * 0.008) * 1.5, 0.0, TAU, 16, UiTheme.COL_GOLD_LIGHT, 1.3)
\t\tminimap_canvas.draw_circle(mps, 2.4, Color(0.95, 0.82, 0.35, 1.0))
\tminimap_canvas.draw_arc(c, live_r, 0.0, TAU, 48, Color(0.831, 0.608, 0.259, 0.44) if is_night_mm else Color(0.92, 0.89, 0.82, 0.32), 1.2)
\t# Objective dot (player-relative direction clamped to minimap rim)
\tvar obj_v: Variant = _minimap_data.get("obj", Vector2(-1, -1))
\tif obj_v is Vector2 and obj_v.x >= 0.0:
\t\tvar mpo := Vector2(c.x + (obj_v.x - ppos.x) * mm_scale, c.y + (obj_v.y - ppos.y) * mm_scale)
\t\tif mpo.distance_to(c) > rad - 5.0:
\t\t\tmpo = c + (mpo - c).normalized() * (rad - 6.0)
\t\tminimap_canvas.draw_circle(mpo, 3.0, UiTheme.COL_GOLD_LIGHT)
\t# Player dot dead-center inside their live sight circle
\tminimap_canvas.draw_line(c, c + facing.normalized() * 8.5, Color(0.96, 0.88, 0.65, 0.82), 1.6)
\tminimap_canvas.draw_circle(c, 3.0, UiTheme.COL_PAPER)
\tfor fade_i in range(4):
\t\tvar fr: float = lerpf(rad * 0.74, rad - 1.0, float(fade_i) / 3.0)
\t\tvar fa: float = lerpf(0.10, 0.72, float(fade_i) / 3.0)
\t\tminimap_canvas.draw_arc(c, fr, 0.0, TAU, 48, Color(0.024, 0.020, 0.020, fa), 4.5)
\tvar font: Font = ThemeDB.fallback_font
\tminimap_canvas.draw_string(font, Vector2(c.x - 4.0, 13.0), "B", HORIZONTAL_ALIGNMENT_CENTER, 8.0, 9, UiTheme.COL_GOLD)
\tminimap_canvas.draw_string(font, Vector2(c.x - 4.0, sz - 4.0), "N", HORIZONTAL_ALIGNMENT_CENTER, 8.0, 9, UiTheme.COL_MUTED)
\tminimap_canvas.draw_string(font, Vector2(sz - 12.0, c.y + 3.0), "Đ", HORIZONTAL_ALIGNMENT_CENTER, 8.0, 9, UiTheme.COL_MUTED)
\tminimap_canvas.draw_string(font, Vector2(3.0, c.y + 3.0), "T", HORIZONTAL_ALIGNMENT_CENTER, 8.0, 9, UiTheme.COL_MUTED)

func update_stance(stance: String, noise_level: float, holding_breath: bool, breath_stamina: float = 1.0) -> void:
\tif _silent_hide:
\t\tstance_label.text = "Im lặng [Q]"
\t\tstance_label.add_theme_color_override("font_color", UiTheme.COL_OK)
\telif stance == "sprint":
\t\tstance_label.text = "Chạy [Shift]"
\t\tstance_label.add_theme_color_override("font_color", UiTheme.COL_GOLD_LIGHT)
\telif stance == "sneak":
\t\tstance_label.text = "Rón rén [Ctrl]"
\t\tstance_label.add_theme_color_override("font_color", UiTheme.COL_OK)
\telse:
\t\tstance_label.text = "Đi bộ · [Shift]/[Ctrl]/[Q]"
\t\tstance_label.add_theme_color_override("font_color", Color(0.918, 0.886, 0.816, 0.85))

\tif _detection_ratio > 0.02:
\t\tnoise_pct_label.text = "Bị soi %d%%" % int(round(_detection_ratio * 100.0))
\t\tnoise_pct_label.add_theme_color_override("font_color", UiTheme.COL_CRIMSON_LIGHT)
\t\tnoise_bar.value = _detection_ratio * 100.0
\telse:
\t\tnoise_pct_label.text = "Âm lượng %d%%" % int(round(noise_level))
\t\tnoise_bar.value = noise_level
\t\tvar zone: int = 2 if noise_level >= 68.0 else (1 if noise_level >= 40.0 else 0)
\t\tif zone != _last_noise_zone:
\t\t\t_last_noise_zone = zone
\t\t\tvar fill_c: Color = UiTheme.COL_CRIMSON_LIGHT if zone == 2 else (UiTheme.COL_GOLD_LIGHT if zone == 1 else UiTheme.COL_OK)
\t\t\tnoise_pct_label.add_theme_color_override("font_color", fill_c)
\t\t\tUiTheme.style_progress_bar(noise_bar, fill_c, Color(0.122, 0.110, 0.094, 1.0), Color(0.918, 0.886, 0.816, 0.15))

\tvar r: Dictionary = GameState.get_room(GameState.room_id)
\tvar guards_raw: Variant = r.get("guards", [])
\tvar has_guards: bool = (guards_raw is Array) and (not guards_raw.is_empty())
\tif bool(r.get("isNight", true)) and has_guards and holding_breath:
\t\tbreath_label.text = "· Nín thở (%d%%)" % int(round(breath_stamina * 100.0))
\t\tbreath_label.visible = true
\telse:
\t\tbreath_label.visible = false

func update_pasting(label: String, progress: float) -> void:
\tif label == "":
\t\tpaste_panel.visible = false
\telse:
\t\tpaste_panel.visible = true
\t\tpaste_label.text = label
\t\tpaste_bar.value = progress

func set_prompt(text: String) -> void:
\t_last_prompt_text = text
\tif touch_interact_btn != null:
\t\ttouch_interact_btn.disabled = (text == "" or paste_panel.visible or encounter_open)
\tif text == "" or paste_panel.visible or encounter_open:
\t\tprompt_btn.visible = false
\telse:
\t\tprompt_btn.text = ("[Chạm] " if GameState.touch_controls_enabled else "[Click / Z] ") + text
\t\tprompt_btn.visible = true

func _draw_joystick() -> void:
\tif joy_pad == null:
\t\treturn
\tvar c: Vector2 = joy_pad.size * 0.5
\tvar outer_r: float = minf(joy_pad.size.x, joy_pad.size.y) * 0.46
\tjoy_pad.draw_circle(c, outer_r, Color(0.043, 0.039, 0.035, 0.62))
\tjoy_pad.draw_arc(c, outer_r, 0.0, TAU, 36, Color(0.918, 0.886, 0.816, 0.42), 2.0)
\tvar knob_pos: Vector2 = c + joy_vec * (outer_r * 0.62)
\tjoy_pad.draw_circle(knob_pos, 22.0, Color(0.722, 0.145, 0.118, 0.86))
\tjoy_pad.draw_arc(knob_pos, 22.0, 0.0, TAU, 28, UiTheme.COL_PAPER, 1.5)

func _update_joystick_from_pos(local_pos: Vector2) -> void:
\tif joy_pad == null:
\t\treturn
\tvar c: Vector2 = joy_pad.size * 0.5
\tvar max_r: float = maxf(1.0, minf(joy_pad.size.x, joy_pad.size.y) * 0.36)
\tvar delta_v: Vector2 = local_pos - c
\tif delta_v.length() > max_r:
\t\tdelta_v = delta_v.normalized() * max_r
\tjoy_vec = delta_v / max_r
\tjoy_pad.queue_redraw()
\ttouch_input_changed.emit(joy_vec, touch_breath_held)

func _on_joystick_input(event: InputEvent) -> void:
\tif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
\t\tif event.pressed:
\t\t\tjoy_dragging = true
\t\t\t_update_joystick_from_pos(event.position)
\t\telse:
\t\t\tjoy_dragging = false
\t\t\tjoy_vec = Vector2.ZERO
\t\t\tif joy_pad != null:
\t\t\t\tjoy_pad.queue_redraw()
\t\t\ttouch_input_changed.emit(Vector2.ZERO, touch_breath_held)
\telif event is InputEventMouseMotion and joy_dragging:
\t\t_update_joystick_from_pos(event.position)
\telif event is InputEventScreenTouch:
\t\tif event.pressed:
\t\t\tjoy_dragging = true
\t\t\t_update_joystick_from_pos(event.position)
\t\telse:
\t\t\tjoy_dragging = false
\t\t\tjoy_vec = Vector2.ZERO
\t\t\tif joy_pad != null:
\t\t\t\tjoy_pad.queue_redraw()
\t\t\ttouch_input_changed.emit(Vector2.ZERO, touch_breath_held)
\telif event is InputEventScreenDrag and joy_dragging:
\t\t_update_joystick_from_pos(event.position)

func _on_touch_breath_down() -> void:
\ttouch_breath_held = true
\tif touch_breath_btn != null:
\t\tUiTheme.style_button(touch_breath_btn, "primary", 13)
\ttouch_input_changed.emit(joy_vec, true)

func _on_touch_breath_up() -> void:
\ttouch_breath_held = false
\tif touch_breath_btn != null:
\t\tUiTheme.style_button(touch_breath_btn, "default", 13)
\ttouch_input_changed.emit(joy_vec, false)

func show_toast(msg: String) -> void:
\tif encounter_open:
\t\treturn
\ttoast_label.text = msg
\ttoast_panel.visible = true
\ttoast_timer = 5.0

func _open_modal(kind: String, title: String) -> void:
\tvar was_closed: bool = (current_modal == "")
\tcurrent_modal = kind
\tmodal_title.text = title
\tmodal_backdrop.visible = true
\tmodal_panel.visible = true
\t_clear_node(modal_content)
\tif was_closed:
\t\tSoundEngine.play_sfx("modal_open")

func _on_route_pressed() -> void:
\tSoundEngine.play_sfx("ui_click")
\troute_map_pressed.emit()

func _on_skip_pressed() -> void:
\tSoundEngine.play_sfx("ui_click")
\tskip_map_pressed.emit()

func _on_interact_pressed() -> void:
\tinteract_pressed.emit()

func _on_pause_skip() -> void:
\tSoundEngine.play_sfx("ui_click")
\tclose_modal()
\tGameState.skip_to_next_map()

func _on_pause_return_title() -> void:
\tSoundEngine.play_sfx("ui_click")
\tclose_modal()
\treturn_title_pressed.emit()

func _on_slot_pressed(mode: String, slot: int) -> void:
\tif mode == "save":
\t\tGameState.save_game(slot)
\t\tclose_modal()
\telse:
\t\tif GameState.load_game(slot):
\t\t\tSoundEngine.play_sfx("save_chime")
\t\t\tsave_loaded.emit()
\t\t\tclose_modal()

func _on_archive_tab(tab_name: String) -> void:
\tSoundEngine.play_sfx("tab_switch")
\tarchive_tab = tab_name
\topen_archive()

func _on_archive_chapter(ch: int) -> void:
\tSoundEngine.play_sfx("tab_switch")
\tarchive_chapter = ch
\topen_archive()

func _on_gamma_changed(v: float, gl: Label) -> void:
\tGameState.night_gamma = v
\tif is_instance_valid(gl):
\t\tgl.text = "Độ sáng / Tầm nhìn ban đêm (Gamma): %d%%" % int(round(v * 100.0))
\tGameState.save_settings()

func _on_text_speed_changed(spd: String) -> void:
\tSoundEngine.play_sfx("tab_switch")
\tGameState.text_speed = spd
\tGameState.save_settings()
\topen_settings()

func _on_sfx_toggled() -> void:
\tGameState.sfx_enabled = not GameState.sfx_enabled
\tGameState.save_settings()
\tSoundEngine.play_sfx("ui_click")
\topen_settings()

func _on_sfx_vol_changed(v: float, lbl: Label) -> void:
\tGameState.sfx_volume = v
\tif is_instance_valid(lbl):
\t\tlbl.text = "Tiếng động (SFX): %d%%" % int(round(v * 100.0))
\tGameState.save_settings()

func _on_bgm_toggled() -> void:
\tGameState.bgm_enabled = not GameState.bgm_enabled
\tGameState.save_settings()
\tSoundEngine.play_sfx("ui_click")
\topen_settings()

func _on_bgm_vol_changed(v: float, lbl: Label) -> void:
\tGameState.bgm_volume = v
\tif is_instance_valid(lbl):
\t\tlbl.text = "Nhạc nền & Âm thanh môi trường: %d%%" % int(round(v * 100.0))
\tGameState.save_settings()

func _on_whisper_toggled() -> void:
\tGameState.whisper_enabled = not GameState.whisper_enabled
\tGameState.save_settings()
\tSoundEngine.play_sfx("ui_click")
\topen_settings()

func _on_whisper_vol_changed(v: float, lbl: Label) -> void:
\tGameState.whisper_volume = v
\tif is_instance_valid(lbl):
\t\tlbl.text = "Tiếng thầm hội thoại: %d%%" % int(round(v * 100.0))
\tGameState.save_settings()

func _on_device_toggled() -> void:
\tGameState.touch_controls_enabled = not GameState.touch_controls_enabled
\tGameState.device_selected = true
\tGameState.save_settings()
\tSoundEngine.play_sfx("tab_switch")
\t_apply_encounter_open_state()
\topen_settings()

func _on_pause_route_map() -> void:
\tSoundEngine.play_sfx("ui_click")
\tclose_modal()
\troute_map_pressed.emit()

func open_pause() -> void:
\tpause_toggled.emit(true)
\t_open_modal("pause", "Tạm Dừng — Chương %d" % GameState.chapter)
\tvar btns: Array = [
\t\t{"label": "Tiếp Tục Chơi", "var": "primary", "cb": close_modal},
\t\t{"label": "Lộ Trình 15 Địa Điểm [M]", "var": "gold", "cb": _on_pause_route_map},
\t\t{"label": "Ký Ức (23 Tư Liệu · 34 Bí Mật) [C]", "var": "default", "cb": open_archive},
\t\t{"label": "Túi Vải Gai [I]", "var": "default", "cb": open_inventory},
\t\t{"label": "Qua Map Sau (Hoàn Thành Nhiệm Vụ) →", "var": "gold", "cb": _on_pause_skip},
\t\t{"label": "Lưu Hành Trình (3 Ô)", "var": "default", "cb": open_save_load.bind("save")},
\t\t{"label": "Tải Hành Trình (3 Ô)", "var": "default", "cb": open_save_load.bind("load")},
\t\t{"label": "Thiết Lập (Ánh Sáng & Âm Thanh)", "var": "default", "cb": open_settings},
\t\t{"label": "Lời Cảm Ơn", "var": "default", "cb": open_credits},
\t\t{"label": "Về Màn Hình Chính", "var": "ghost", "cb": _on_pause_return_title},
\t]
\tfor b_def in btns:
\t\tvar b := Button.new()
\t\tb.focus_mode = Control.FOCUS_NONE
\t\tb.text = str(b_def["label"])
\t\tb.custom_minimum_size = Vector2(0, 40)
\t\tUiTheme.style_button(b, str(b_def["var"]), 14)
\t\tb.pressed.connect(b_def["cb"])
\t\tmodal_content.add_child(b)

func open_save_load(mode: String) -> void:
\t_open_modal("saveload", "Lưu Hành Trình (3 Ô)" if mode == "save" else "Tải Hành Trình (3 Ô)")
\tfor slot in [1, 2, 3]:
\t\tvar info: Dictionary = GameState.get_save_slot_info(slot)
\t\tvar b := Button.new()
\t\tb.focus_mode = Control.FOCUS_NONE
\t\tb.alignment = HORIZONTAL_ALIGNMENT_LEFT
\t\tb.custom_minimum_size = Vector2(0, 62)
\t\tif info.is_empty():
\t\t\tb.text = "Ô LƯU %d — Trống (chưa có dữ liệu)" % slot
\t\t\tif mode == "load":
\t\t\t\tb.disabled = true
\t\telse:
\t\t\tvar docs_raw: Variant = info.get("unlockedDocs", [])
\t\t\tvar secs_raw: Variant = info.get("foundSecrets", [])
\t\t\tvar docs_count: int = docs_raw.size() if docs_raw is Array else 0
\t\t\tvar secs_count: int = secs_raw.size() if secs_raw is Array else 0
\t\t\tb.text = "Ô LƯU %d — %s (%s) · Chương %d\\n%s · Tư liệu %d/23 · Bí mật %d/34" % [
\t\t\t\tslot,
\t\t\t\tstr(info.get("playerName", "Minh")),
\t\t\t\t"Nữ" if str(info.get("gender", "nam")) == "nu" else "Nam",
\t\t\t\tint(info.get("chapter", 1)),
\t\t\t\tstr(info.get("lastSaveLabel", "")),
\t\t\t\tdocs_count,
\t\t\t\tsecs_count
\t\t\t]
\t\tUiTheme.style_button(b, "default", 13)
\t\tb.pressed.connect(_on_slot_pressed.bind(mode, slot))
\t\tmodal_content.add_child(b)

func open_settings() -> void:
\t_open_modal("settings", "Thiết Lập")
\tvar gl := Label.new()
\tgl.text = "Độ sáng / Tầm nhìn ban đêm (Gamma): %d%%" % int(round(GameState.night_gamma * 100.0))
\tgl.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\tmodal_content.add_child(gl)
\tvar slider := HSlider.new()
\tslider.min_value = 0.55
\tslider.max_value = 1.25
\tslider.step = 0.05
\tslider.value = GameState.night_gamma
\tslider.value_changed.connect(_on_gamma_changed.bind(gl))
\tmodal_content.add_child(slider)
\tvar hint := Label.new()
\thint.text = "Tăng thanh trượt giúp mở rộng bán kính đèn dầu & giảm độ sâu sương mù đêm ở Chương 1."
\thint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\thint.add_theme_color_override("font_color", UiTheme.COL_MUTED)
\tmodal_content.add_child(hint)

\tvar sfx_row := HBoxContainer.new()
\tsfx_row.add_theme_constant_override("separation", 10)
\tmodal_content.add_child(sfx_row)
\tvar sfx_l := Label.new()
\tsfx_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tsfx_l.text = "Tiếng động (SFX): %d%%" % int(round(GameState.sfx_volume * 100.0))
\tsfx_l.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\tsfx_row.add_child(sfx_l)
\tvar sfx_btn := Button.new()
\tsfx_btn.focus_mode = Control.FOCUS_NONE
\tsfx_btn.text = "Đang Bật" if GameState.sfx_enabled else "Tắt Tiếng"
\tUiTheme.style_button(sfx_btn, "primary" if GameState.sfx_enabled else "ghost", 12)
\tsfx_btn.pressed.connect(_on_sfx_toggled)
\tsfx_row.add_child(sfx_btn)
\tvar sfx_sl := HSlider.new()
\tsfx_sl.min_value = 0.0
\tsfx_sl.max_value = 1.0
\tsfx_sl.step = 0.05
\tsfx_sl.value = GameState.sfx_volume
\tsfx_sl.value_changed.connect(_on_sfx_vol_changed.bind(sfx_l))
\tmodal_content.add_child(sfx_sl)

\tvar bgm_row := HBoxContainer.new()
\tbgm_row.add_theme_constant_override("separation", 10)
\tmodal_content.add_child(bgm_row)
\tvar bgm_l := Label.new()
\tbgm_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tbgm_l.text = "Nhạc nền & Âm thanh môi trường: %d%%" % int(round(GameState.bgm_volume * 100.0))
\tbgm_l.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\tbgm_row.add_child(bgm_l)
\tvar bgm_btn := Button.new()
\tbgm_btn.focus_mode = Control.FOCUS_NONE
\tbgm_btn.text = "Đang Bật" if GameState.bgm_enabled else "Tắt Tiếng"
\tUiTheme.style_button(bgm_btn, "primary" if GameState.bgm_enabled else "ghost", 12)
\tbgm_btn.pressed.connect(_on_bgm_toggled)
\tbgm_row.add_child(bgm_btn)
\tvar bgm_sl := HSlider.new()
\tbgm_sl.min_value = 0.0
\tbgm_sl.max_value = 1.0
\tbgm_sl.step = 0.05
\tbgm_sl.value = GameState.bgm_volume
\tbgm_sl.value_changed.connect(_on_bgm_vol_changed.bind(bgm_l))
\tmodal_content.add_child(bgm_sl)

\tvar wh_row := HBoxContainer.new()
\twh_row.add_theme_constant_override("separation", 10)
\tmodal_content.add_child(wh_row)
\tvar wh_l := Label.new()
\twh_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\twh_l.text = "Tiếng thầm hội thoại: %d%%" % int(round(GameState.whisper_volume * 100.0))
\twh_l.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\twh_row.add_child(wh_l)
\tvar wh_btn := Button.new()
\twh_btn.focus_mode = Control.FOCUS_NONE
\twh_btn.text = "Đang Bật" if GameState.whisper_enabled else "Tắt Tiếng"
\tUiTheme.style_button(wh_btn, "primary" if GameState.whisper_enabled else "ghost", 12)
\twh_btn.pressed.connect(_on_whisper_toggled)
\twh_row.add_child(wh_btn)
\tvar wh_sl := HSlider.new()
\twh_sl.min_value = 0.0
\twh_sl.max_value = 1.0
\twh_sl.step = 0.05
\twh_sl.value = GameState.whisper_volume
\twh_sl.value_changed.connect(_on_whisper_vol_changed.bind(wh_l))
\tmodal_content.add_child(wh_sl)

\tvar sp_lbl := Label.new()
\tsp_lbl.text = "Tốc độ hiện chữ hội thoại:"
\tsp_lbl.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\tmodal_content.add_child(sp_lbl)
\tvar sp_row := HBoxContainer.new()
\tsp_row.add_theme_constant_override("separation", 8)
\tmodal_content.add_child(sp_row)
\tfor opt in [{"k": "cham", "l": "Chậm"}, {"k": "vua", "l": "Vừa"}, {"k": "nhanh", "l": "Nhanh"}, {"k": "ngay", "l": "Ngay"}]:
\t\tvar ob := Button.new()
\t\tob.focus_mode = Control.FOCUS_NONE
\t\tob.text = str(opt["l"])
\t\tUiTheme.style_button(ob, "primary" if GameState.text_speed == str(opt["k"]) else "default", 12)
\t\tob.pressed.connect(_on_text_speed_changed.bind(str(opt["k"])))
\t\tsp_row.add_child(ob)

\tvar dev_row := HBoxContainer.new()
\tdev_row.add_theme_constant_override("separation", 10)
\tmodal_content.add_child(dev_row)
\tvar dev_l := Label.new()
\tdev_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tdev_l.text = "Thiết bị điều khiển (Joystick ảo):"
\tdev_l.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\tdev_row.add_child(dev_l)
\tvar dev_btn := Button.new()
\tdev_btn.focus_mode = Control.FOCUS_NONE
\tdev_btn.text = "Mobile (Cảm ứng)" if GameState.touch_controls_enabled else "PC (Bàn phím)"
\tUiTheme.style_button(dev_btn, "gold" if GameState.touch_controls_enabled else "default", 12)
\tdev_btn.pressed.connect(_on_device_toggled)
\tdev_row.add_child(dev_btn)

func open_credits() -> void:
\t_open_modal("credits", "Lời Cảm Ơn")
\tvar txt := Label.new()
\ttxt.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\ttxt.add_theme_font_size_override("font_size", 14)
\ttxt.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\ttxt.text = "Ngọn Lửa Dưới Tro Tàn (Hà Nội, 1945)\\n\\nTrò chơi lấy cảm hứng từ những câu chuyện đời thường của người dân Hà Nội trong mùa thu Cách mạng Tháng Tám 1945 — từ những tờ truyền đơn in đá trong ngõ nhỏ đến biển người Ba Đình ngày 2/9.\\n\\nTrân trọng tri ân các nhân chứng lịch sử, tư liệu báo chí và thế hệ đi trước đã giữ trọn ngọn lửa độc lập cho đất nước."
\tmodal_content.add_child(txt)

func open_archive() -> void:
\t_open_modal("archive", "Ký Ức (%d/23 tư liệu · %d/34 chi tiết ẩn)" % [GameState.unlocked_docs.size(), GameState.found_secrets.size()])
\tvar tabs := HBoxContainer.new()
\ttabs.add_theme_constant_override("separation", 8)
\tmodal_content.add_child(tabs)

\tvar b_docs := Button.new()
\tb_docs.focus_mode = Control.FOCUS_NONE
\tb_docs.text = "23 Tư Liệu Lịch Sử"
\tUiTheme.style_button(b_docs, "primary" if archive_tab == "docs" else "default", 12)
\tb_docs.pressed.connect(_on_archive_tab.bind("docs"))
\ttabs.add_child(b_docs)

\tvar b_sec := Button.new()
\tb_sec.focus_mode = Control.FOCUS_NONE
\tb_sec.text = "34 Chi Tiết Ẩn"
\tUiTheme.style_button(b_sec, "primary" if archive_tab == "secrets" else "default", 12)
\tb_sec.pressed.connect(_on_archive_tab.bind("secrets"))
\ttabs.add_child(b_sec)

\tfor ch in [0, 1, 2, 3]:
\t\tvar bc := Button.new()
\t\tbc.focus_mode = Control.FOCUS_NONE
\t\tbc.text = "Tất cả" if ch == 0 else ("Ch.%d" % ch)
\t\tUiTheme.style_button(bc, "gold" if archive_chapter == ch else "ghost", 12)
\t\tbc.pressed.connect(_on_archive_chapter.bind(ch))
\t\ttabs.add_child(bc)

\tif archive_tab == "docs":
\t\tfor d_raw in GameState.archive_docs:
\t\t\tvar d: Dictionary = d_raw
\t\t\tif archive_chapter != 0 and int(d.get("chapter", 1)) != archive_chapter:
\t\t\t\tcontinue
\t\t\tvar did: String = str(d.get("id", ""))
\t\t\tvar unlocked: bool = GameState.unlocked_docs.has(did) or GameState.global_docs.has(did)
\t\t\tvar card := PanelContainer.new()
\t\t\tcard.add_theme_stylebox_override("panel", UiTheme.make_style(UiTheme.COL_CARD, Color(0.92, 0.89, 0.82, 0.28) if unlocked else Color(0.92, 0.89, 0.82, 0.10), 1, 12, 10, 2))
\t\t\tmodal_content.add_child(card)
\t\t\tvar cv := VBoxContainer.new()
\t\t\tcard.add_child(cv)
\t\t\tvar title := Label.new()
\t\t\ttitle.text = ("%s (Ch.%d · %s)" % [str(d.get("title", "")), int(d.get("chapter", 1)), str(d.get("date", ""))]) if unlocked else ("Tư liệu chưa mở khóa (Ch.%d)" % int(d.get("chapter", 1)))
\t\t\ttitle.add_theme_color_override("font_color", UiTheme.COL_GOLD_LIGHT if unlocked else UiTheme.COL_MUTED)
\t\t\tcv.add_child(title)
\t\t\tif unlocked:
\t\t\t\tvar body := Label.new()
\t\t\t\tbody.text = str(d.get("excerpt", "")) + "\\n" + str(d.get("context", ""))
\t\t\t\tbody.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\t\t\t\tbody.add_theme_font_size_override("font_size", 12)
\t\t\t\tbody.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\t\t\t\tcv.add_child(body)
\telse:
\t\tfor s_raw in GameState.hidden_secrets:
\t\t\tvar s: Dictionary = s_raw
\t\t\tif archive_chapter != 0 and int(s.get("chapter", 1)) != archive_chapter:
\t\t\t\tcontinue
\t\t\tvar sid: String = str(s.get("id", ""))
\t\t\tvar found: bool = GameState.found_secrets.has(sid) or GameState.global_secrets.has(sid)
\t\t\tvar card := PanelContainer.new()
\t\t\tcard.add_theme_stylebox_override("panel", UiTheme.make_style(UiTheme.COL_CARD, Color(0.83, 0.61, 0.26, 0.45) if found else Color(0.92, 0.89, 0.82, 0.10), 1, 12, 8, 2))
\t\t\tmodal_content.add_child(card)
\t\t\tvar l := Label.new()
\t\t\tl.text = ("%s (Ch.%d · %s)\\n%s" % [str(s.get("title", "")), int(s.get("chapter", 1)), str(s.get("location", "")), str(s.get("description", ""))]) if found else ("Chi tiết ẩn chưa khám phá (Ch.%d)" % int(s.get("chapter", 1)))
\t\t\tl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\t\t\tl.add_theme_font_size_override("font_size", 12)
\t\t\tl.add_theme_color_override("font_color", UiTheme.COL_PAPER if found else UiTheme.COL_MUTED)
\t\t\tcard.add_child(l)

func open_inventory() -> void:
\t_open_modal("inventory", "Túi Vải Gai (%d vật phẩm)" % GameState.inventory_ids.size())
\tif GameState.inventory_ids.is_empty():
\t\tvar empty := Label.new()
\t\tempty.text = "Chiếc túi vải hiện đang trống."
\t\tempty.add_theme_color_override("font_color", UiTheme.COL_MUTED)
\t\tmodal_content.add_child(empty)
\t\treturn
\tfor id in GameState.inventory_ids:
\t\tvar it_raw: Variant = GameState.inventory_catalog.get(id, {})
\t\tvar it: Dictionary = it_raw if it_raw is Dictionary else {}
\t\tvar card := PanelContainer.new()
\t\tcard.add_theme_stylebox_override("panel", UiTheme.make_style(UiTheme.COL_CARD, Color(0.92, 0.89, 0.82, 0.25), 1, 12, 10, 2))
\t\tmodal_content.add_child(card)
\t\tvar row := HBoxContainer.new()
\t\trow.add_theme_constant_override("separation", 14)
\t\tcard.add_child(row)
\t\tvar sketch: String = str(it.get("sketchType", "satchel"))
\t\tvar tex: Texture2D = UiTheme.load_tex("res://assets/items/%s.png" % sketch)
\t\tif tex == null:
\t\t\ttex = UiTheme.load_tex("res://assets/items/%s.svg" % sketch)
\t\tif tex != null:
\t\t\tvar tr_img := TextureRect.new()
\t\t\ttr_img.texture = tex
\t\t\ttr_img.custom_minimum_size = Vector2(56, 56)
\t\t\ttr_img.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
\t\t\ttr_img.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
\t\t\trow.add_child(tr_img)
\t\tvar v := VBoxContainer.new()
\t\tv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\t\trow.add_child(v)
\t\tvar name_l := Label.new()
\t\tvar extra: String = (" (%d tờ)" % GameState.leaflets_remaining) if id == "item_leaflets" else ""
\t\tname_l.text = str(it.get("name", id)) + extra
\t\tname_l.add_theme_color_override("font_color", UiTheme.COL_GOLD_LIGHT)
\t\tv.add_child(name_l)
\t\tvar note := Label.new()
\t\tnote.text = str(it.get("memoryNote", ""))
\t\tnote.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\t\tnote.add_theme_font_size_override("font_size", 12)
\t\tnote.add_theme_color_override("font_color", UiTheme.COL_MUTED)
\t\tv.add_child(note)

func open_route_map() -> void:
\troute_map_pressed.emit()

func start_heartbeat_duel(spotter_label: String) -> void:
\thb_active = true
\thb_spotter = spotter_label if spotter_label != "" else "Lính tuần"
\thb_hits = 0
\thb_timer = HB_MAX_TIME
\thb_phase = 0.0
\thb_spawn_accum = 0.0
\thb_feedback = "none"
\thb_feedback_timer = 0.0
\thb_beats = [
\t\t{"side": "L", "progress": 0.12},
\t\t{"side": "R", "progress": -0.46},
\t]
\tif hb_layer != null:
\t\thb_layer.visible = true
\tif hb_canvas != null:
\t\thb_canvas.queue_redraw()
\tSoundEngine.play_sfx("alert")

func stop_heartbeat_duel() -> void:
\thb_active = false
\thb_beats = []
\tif hb_layer != null:
\t\thb_layer.visible = false

func _fail_heartbeat(detail: String) -> void:
\tvar spot: String = hb_spotter
\tstop_heartbeat_duel()
\tSoundEngine.play_sfx("alert")
\theartbeat_failed.emit({
\t\t"title": "Nhịp tim mất kiểm soát!",
\t\t"detail": detail,
\t\t"historicalNote": "Trong đêm giới nghiêm Hà Nội tháng 7/1945, chỉ một khoảnh khắc hoảng loạn trước ánh đèn pin cũng đủ khiến toàn bộ đường dây bị lộ.",
\t\t"hint": "Quan sát nửa trái tim vàng trượt vào tâm: bấm Q / Chuột trái cho bên TRÁI, E / Chuột phải cho bên PHẢI.",
\t\t"spotter": spot,
\t\t"restartFromBeginning": true,
\t})

func handle_heartbeat_side(side: String) -> void:
\tif not hb_active or hb_beats.is_empty():
\t\treturn
\tvar head: Dictionary = hb_beats[0]
\tvar expected: String = str(head.get("side", "L"))
\tvar prog: float = float(head.get("progress", 0.0))
\tif side == expected and absf(prog - 1.0) <= HB_HIT_WINDOW:
\t\tSoundEngine.play_sfx("heartbeat")
\t\thb_hits += 1
\t\thb_beats.pop_front()
\t\thb_feedback = "hit"
\t\thb_feedback_timer = 0.25
\t\tif hb_hits >= HB_REQUIRED_HITS:
\t\t\tstop_heartbeat_duel()
\t\t\tSoundEngine.play_sfx("stamp_success")
\t\t\theartbeat_won.emit()
\t\t\treturn
\t\tif hb_beats.size() < 2:
\t\t\tvar last_b: Dictionary = hb_beats[hb_beats.size() - 1] if not hb_beats.is_empty() else {"side": side, "progress": 0.6}
\t\t\tvar next_side: String = "R" if str(last_b.get("side", "L")) == "L" else "L"
\t\t\tvar next_prog: float = minf(0.0, float(last_b.get("progress", 0.6)) - 0.56)
\t\t\thb_beats.append({"side": next_side, "progress": next_prog})
\telse:
\t\t_fail_heartbeat("⚠️ Bấm lệch nhịp tim hoặc sai bên trước đèn pin của %s! Hành trình phải làm lại từ đầu." % hb_spotter)

func _step_heartbeat(delta: float) -> void:
\thb_phase = fmod(hb_phase + delta * 1.15, 1.0)
\thb_timer = maxf(0.0, hb_timer - delta)
\tif hb_feedback_timer > 0.0:
\t\thb_feedback_timer -= delta
\t\tif hb_feedback_timer <= 0.0:
\t\t\thb_feedback = "none"
\tvar spd: float = 0.68 + float(hb_hits) * 0.06
\tfor b in hb_beats:
\t\tif b is Dictionary:
\t\t\tb["progress"] = float(b.get("progress", 0.0)) + delta * spd
\tif not hb_beats.is_empty():
\t\tvar front: Dictionary = hb_beats[0]
\t\tif float(front.get("progress", 0.0)) > 1.24:
\t\t\t_fail_heartbeat("⚠️ Không kịp bấm đúng nhịp tim trước %s! Hành trình phải làm lại từ đầu." % hb_spotter)
\t\t\treturn
\tif hb_timer <= 0.0:
\t\t_fail_heartbeat("⚠️ Hết thời gian trấn tĩnh nhịp tim trước %s! Hành trình phải làm lại từ đầu." % hb_spotter)
\t\treturn
\thb_spawn_accum += delta
\tif hb_beats.size() < 3 and hb_spawn_accum > 0.72:
\t\thb_spawn_accum = 0.0
\t\tvar last_d: Dictionary = hb_beats[hb_beats.size() - 1] if not hb_beats.is_empty() else {"side": "L", "progress": 0.4}
\t\tvar ns: String = "R" if str(last_d.get("side", "L")) == "L" else "L"
\t\tvar np: float = minf(-0.1, float(last_d.get("progress", 0.4)) - 0.58)
\t\thb_beats.append({"side": ns, "progress": np})
\tif hb_canvas != null:
\t\thb_canvas.queue_redraw()

func _input(event: InputEvent) -> void:
\tif not hb_active:
\t\treturn
\tif event is InputEventKey and event.pressed and not event.echo:
\t\tvar code: Key = event.physical_keycode
\t\tif code == KEY_Q:
\t\t\tget_viewport().set_input_as_handled()
\t\t\thandle_heartbeat_side("L")
\t\telif code == KEY_E:
\t\t\tget_viewport().set_input_as_handled()
\t\t\thandle_heartbeat_side("R")

func _on_hb_gui_input(event: InputEvent) -> void:
\tif not hb_active:
\t\treturn
\tif event is InputEventMouseButton and event.pressed:
\t\tif event.button_index == MOUSE_BUTTON_LEFT:
\t\t\thandle_heartbeat_side("L")
\t\telif event.button_index == MOUSE_BUTTON_RIGHT:
\t\t\thandle_heartbeat_side("R")

func _draw_heart_shape(canvas: Control, center: Vector2, sz: float, col: Color, outline: Color, lw: float = 2.0) -> void:
\tvar pts := PackedVector2Array()
\tfor i in range(28):
\t\tvar t: float = TAU * float(i) / 28.0
\t\tvar hx: float = 16.0 * pow(sin(t), 3.0)
\t\tvar hy: float = -(13.0 * cos(t) - 5.0 * cos(2.0 * t) - 2.0 * cos(3.0 * t) - cos(4.0 * t))
\t\tpts.append(center + Vector2(hx, hy) * (sz / 17.0))
\tcanvas.draw_colored_polygon(pts, col)
\tpts.append(pts[0])
\tcanvas.draw_polyline(pts, outline, lw, true)

func _draw_half_heart(canvas: Control, center: Vector2, sz: float, side: String, col: Color, lw: float = 3.5) -> void:
\tvar pts := PackedVector2Array()
\tvar dir: float = -1.0 if side == "L" else 1.0
\tfor i in range(15):
\t\tvar t: float = PI * float(i) / 14.0
\t\tvar hx: float = 16.0 * pow(sin(t), 3.0) * dir
\t\tvar hy: float = -(13.0 * cos(t) - 5.0 * cos(2.0 * t) - 2.0 * cos(3.0 * t) - cos(4.0 * t))
\t\tpts.append(center + Vector2(hx, hy) * (sz / 17.0))
\tcanvas.draw_polyline(pts, col, lw, true)

func _draw_heartbeat() -> void:
\tif hb_canvas == null or not hb_active:
\t\treturn
\tvar w: float = hb_canvas.size.x
\tvar h: float = hb_canvas.size.y
\tvar cx: float = w * 0.5
\tvar font: Font = ThemeDB.fallback_font
\t# Dark crimson wood-grain vignette + vertical red streak (matching DOORS reference)
\thb_canvas.draw_rect(Rect2(0, 0, w, h), Color(0.075, 0.015, 0.015, 0.94), true)
\thb_canvas.draw_rect(Rect2(cx - 8.0, 0.0, 16.0, h), Color(0.55, 0.08, 0.08, 0.28), true)
\tfor i in range(0, int(w), 48):
\t\thb_canvas.draw_line(Vector2(float(i), 0), Vector2(float(i), h), Color(0.20, 0.04, 0.04, 0.14), 2.0)

\t# Progress dots (top right)
\tfor di in range(HB_REQUIRED_HITS):
\t\tvar dx: float = w - 28.0 - float(HB_REQUIRED_HITS - 1 - di) * 20.0
\t\tvar hit_done: bool = di < hb_hits
\t\thb_canvas.draw_circle(Vector2(dx, 32.0), 6.0, Color(0.95, 0.85, 0.58, 1.0) if hit_done else Color(0.4, 0.2, 0.2, 0.6))

\t# Translucent pulsing top heart
\tvar top_pulse: float = 1.0 + sin(hb_phase * TAU) * 0.12
\t_draw_heart_shape(hb_canvas, Vector2(cx, h * 0.26), 40.0 * top_pulse, Color(0.52, 0.18, 0.18, 0.32), Color(0.85, 0.72, 0.72, 0.55), 2.0)

\t# Blue-white mouse icon with active L/R button highlight + OR Q/E
\tvar next_side: String = "L"
\tif not hb_beats.is_empty():
\t\tnext_side = str(hb_beats[0].get("side", "L"))
\tvar my: float = h * 0.49
\tvar mw: float = 46.0
\tvar mh: float = 68.0
\tvar mr := Rect2(cx - mw * 0.5, my - mh * 0.5, mw, mh)
\thb_canvas.draw_rect(mr, Color(0.14, 0.18, 0.22, 0.45), true)
\tif next_side == "L":
\t\thb_canvas.draw_rect(Rect2(mr.position.x + 2, mr.position.y + 2, mw * 0.5 - 3, mh * 0.42), Color(0.76, 0.88, 0.98, 0.82), true)
\telse:
\t\thb_canvas.draw_rect(Rect2(cx + 1, mr.position.y + 2, mw * 0.5 - 3, mh * 0.42), Color(0.76, 0.88, 0.98, 0.82), true)
\thb_canvas.draw_rect(mr, Color(0.78, 0.89, 0.98, 0.92), false, 3.0)
\thb_canvas.draw_line(Vector2(cx, mr.position.y), Vector2(cx, mr.position.y + mh * 0.44), Color(0.78, 0.89, 0.98, 0.92), 2.5)
\thb_canvas.draw_line(Vector2(mr.position.x, mr.position.y + mh * 0.44), Vector2(mr.end.x, mr.position.y + mh * 0.44), Color(0.78, 0.89, 0.98, 0.92), 2.5)
\thb_canvas.draw_string(font, Vector2(cx - 80.0, my + mh * 0.5 + 24.0), "OR Q/E", HORIZONTAL_ALIGNMENT_CENTER, 160.0, 16, Color(0.84, 0.91, 0.98, 0.92))

\t# Bottom golden-cream target heart
\tvar target_y: float = h * 0.77
\tvar t_col := Color(0.95, 0.88, 0.66, 0.38) if hb_feedback != "hit" else Color(1.0, 0.96, 0.78, 0.75)
\t_draw_heart_shape(hb_canvas, Vector2(cx, target_y), 46.0, t_col, Color(0.97, 0.91, 0.72, 0.96), 3.0)

\t# Converging golden-cream left/right half-heart crescents
\tvar span: float = minf(w * 0.42, 340.0)
\tfor b_raw in hb_beats:
\t\tif b_raw is Dictionary:
\t\t\tvar bs: String = str(b_raw.get("side", "L"))
\t\t\tvar bp: float = float(b_raw.get("progress", 0.0))
\t\t\tvar off: float = (1.0 - bp) * span
\t\t\tvar bx: float = (cx - off) if bs == "L" else (cx + off)
\t\t\tvar alpha: float = clampf(1.2 - absf(1.0 - bp), 0.15, 1.0)
\t\t\t_draw_half_heart(hb_canvas, Vector2(bx, target_y), 46.0, bs, Color(0.98, 0.91, 0.68, alpha), 4.0)

\t# Subtle spotter caption
\thb_canvas.draw_string(font, Vector2(0.0, 38.0), "Bị %s soi đèn! Trấn tĩnh nhịp tim (%d/%d)" % [hb_spotter, hb_hits, HB_REQUIRED_HITS], HORIZONTAL_ALIGNMENT_CENTER, w, 14, Color(0.95, 0.88, 0.74, 0.90))
`;
}

export function buildChapterHistoryUiGd(): string {
  return `extends CanvasLayer

signal history_closed(chapter_num: int)

const UiTheme = preload("res://scripts/ui_theme.gd")

const HISTORY_DATA: Dictionary = {
\t1: {
\t\t"period": "Chương 1 · Tháng 7 – đầu tháng 8/1945",
\t\t"title": "Đêm Tối Phố Cũ Và Những Tờ Truyền Đơn Giấy Bản",
\t\t"subtitle": "Từ nạn đói Ất Dậu đến ngọn lửa tuyên truyền bí mật giữa lòng Hà Nội",
\t\t"quote": "Khi cả thành phố chìm trong bóng tối, một tờ giấy bản dán đúng chỗ đủ thắp sáng niềm tin cho cả một góc phố.",
\t\t"timeline": [
\t\t\t"9/3/1945 — Nhật đảo chính Pháp tại Đông Dương; thiết lập lệnh giới nghiêm khắp Hà Nội.",
\t\t\t"Tháng 3–7/1945 — Nạn đói Ất Dậu cướp đi sinh mạng của khoảng 2 triệu đồng bào từ Quảng Trị trở ra.",
\t\t\t"Cuối tháng 7/1945 — Các cơ sở Việt Minh nội thành in đá và rải truyền đơn kêu gọi cứu quốc.",
\t\t],
\t\t"slides": [
\t\t\t{
\t\t\t\t"img": "res://assets/history/history_ch1_leaflets.jpg",
\t\t\t\t"year": "Cuối tháng 7/1945",
\t\t\t\t"caption": "Phố cũ Hà Nội đêm giới nghiêm — người liên lạc lặng lẽ dán truyền đơn giấy bản dưới bóng mái ngói.",
\t\t\t\t"text": "Sau cuộc đảo chính ngày 9/3/1945, Hà Nội chìm trong lệnh giới nghiêm, đèn đường bị che tối để phòng không và lính tuần tra dày đặc quanh các ngã tư lớn.\\n\\nChính trong hoàn cảnh khắc nghiệt ấy, các thanh niên cứu quốc giữ liên lạc bằng mật hiệu gõ cửa, đèn dầu vặn nhỏ và những xấp truyền đơn gấp kín trong đáy giỏ.",
\t\t\t},
\t\t\t{
\t\t\t\t"img": "res://assets/history/history_ch1_press.jpg",
\t\t\t\t"year": "Đầu tháng 8/1945",
\t\t\t\t"caption": "Hiệu in đá bí mật sau ngõ chợ — mực in thủ công và giấy bản được chuyền tay trong đêm.",
\t\t\t\t"text": "Những cơ sở cách mạng nội thành hoạt động dựa trên sự che chở thầm lặng của thợ in, tiểu thương và người lao động nghèo. Từng bản in đá được thực hiện gấp rút vào nửa đêm để tránh tiếng động lọt ra ngoài.\\n\\nTruyền đơn và báo bí mật lan qua xưởng thợ, khu chợ và gác trọ, chuẩn bị tinh thần cho thời cơ lịch sử đang tới gần.",
\t\t\t},
\t\t],
\t},
\t2: {
\t\t"period": "Chương 2 · Ngày 15/8 – 17/8/1945",
\t\t"title": "Thời Cơ Ngàn Năm Và Quảng Trường Nhà Hát Lớn",
\t\t"subtitle": "Vận động quần chúng ba giới và bước ngoặt mít tinh chiều 17/8/1945",
\t\t"quote": "Sức mạnh lớn nhất không nằm ở vũ khí trên tay, mà ở khoảnh khắc hàng vạn người xa lạ cùng nhìn về một lá cờ.",
\t\t"timeline": [
\t\t\t"15/8/1945 — Nhật Hoàng tuyên bố đầu hàng Đồng minh vô điều kiện; chính quyền tay sai rệu rã.",
\t\t\t"16/8/1945 — Các tổ tuyên truyền tỏa về xưởng máy, chợ búa và trường học vận động quần chúng.",
\t\t\t"Chiều 17/8/1945 — Biển người tại Quảng trường Nhà hát Lớn biến cuộc mít tinh thành tuần hành ủng hộ Việt Minh.",
\t\t],
\t\t"slides": [
\t\t\t{
\t\t\t\t"img": "res://assets/history/history_ch2_mobilize.jpg",
\t\t\t\t"year": "Ngày 16/8/1945",
\t\t\t\t"caption": "Vận động công nhân, tiểu thương và học sinh Hà Nội trong ngày 16/8/1945.",
\t\t\t\t"text": "Ngay khi tin Nhật đầu hàng lan về Hà Nội đêm 15/8/1945, cục diện xoay chuyển từng giờ. Lực lượng tiên phong thuyết phục sự đồng lòng của thợ cơ khí, tiểu thương buôn vải và học sinh, sinh viên.\\n\\nCác cuộc vận động diễn ra bằng lý lẽ thấu tình đạt lý, giữ kỷ luật ôn hòa và khơi dậy lòng tự tôn dân tộc.",
\t\t\t},
\t\t\t{
\t\t\t\t"img": "res://assets/history/history_ch2_rally.jpg",
\t\t\t\t"year": "Chiều 17/8/1945",
\t\t\t\t"caption": "Chiều 17/8/1945 tại Nhà hát Lớn Hà Nội — cờ đỏ sao vàng tung bay giữa biển người đồng lòng.",
\t\t\t\t"text": "Chiều 17/8/1945, hàng vạn người dân cùng lực lượng Tự vệ cứu quốc chủ động tiến lên lễ đài, kéo lá cờ đỏ sao vàng cỡ lớn và biến quảng trường thành cuộc biểu dương lực lượng của Mặt trận Việt Minh.\\n\\nCuộc mít tinh làm suy sụp hoàn toàn ý chí đối phó của bộ máy cũ, mở đường trực tiếp cho ngày Tổng khởi nghĩa 19/8/1945.",
\t\t\t},
\t\t],
\t},
\t3: {
\t\t"period": "Chương 3 · Ngày 19/8 – 2/9/1945",
\t\t"title": "Tổng Khởi Nghĩa 19/8 Và Nắng Thu Ba Đình",
\t\t"subtitle": "Từ Phủ Khâm sai Bắc Bộ đến bản Tuyên ngôn Độc lập khai sinh nước Việt Nam mới",
\t\t"quote": "Nước Việt Nam có quyền hưởng tự do và độc lập, và sự thật đã thành một nước tự do, độc lập.",
\t\t"timeline": [
\t\t\t"Sáng 19/8/1945 — Hơn 20 vạn đồng bào tập trung trước Nhà hát Lớn, tỏa đi chiếm các công sở trọng yếu.",
\t\t\t"Chiều 19/8/1945 — Nhân dân làm chủ Phủ Khâm sai Bắc Bộ và thuyết phục lực lượng Bảo an binh.",
\t\t\t"2/9/1945 — Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập tại Quảng trường Ba Đình trước 50 vạn đồng bào.",
\t\t],
\t\t"slides": [
\t\t\t{
\t\t\t\t"img": "res://assets/history/history_ch3_palace.jpg",
\t\t\t\t"year": "Ngày 19/8/1945",
\t\t\t\t"caption": "Sáng và chiều 19/8/1945 — đoàn người tiếp quản Phủ Khâm sai Bắc Bộ trong không khí hào hùng.",
\t\t\t\t"text": "Sáng 19/8/1945, hơn 20 vạn đồng bào chia thành nhiều mũi tiến về Phủ Khâm sai Bắc Bộ, Trại Bảo an binh, Kho bạc và Sở Cảnh sát Trung ương.\\n\\nĐêm 19/8, Hà Nội rực sáng ánh đèn và sắc đỏ của cờ sao, cùng nhau giữ gìn an ninh trật tự chờ đón ngày lễ lớn nhất của dân tộc.",
\t\t\t},
\t\t\t{
\t\t\t\t"img": "res://assets/history/history_ch3_badinh.jpg",
\t\t\t\t"year": "Ngày 2/9/1945",
\t\t\t\t"caption": "Sáng 2/9/1945 tại Quảng trường Ba Đình — cả đất nước lắng nghe lời Tuyên ngôn Độc lập.",
\t\t\t\t"text": "Đúng 14 giờ ngày 2/9/1945, Chủ tịch Hồ Chí Minh đọc bản Tuyên ngôn Độc lập tại Quảng trường Ba Đình, khai sinh nước Việt Nam Dân chủ Cộng hòa.\\n\\nNgọn lửa nhỏ âm ỉ dưới tro tàn của những đêm tối Hà Nội năm 1945 từ đây đã trở thành ánh sáng độc lập cho muôn thế hệ mai sau.",
\t\t\t},
\t\t],
\t},
}

var is_open: bool = false
var current_chapter: int = 1
var slide_index: int = 0
var root_bg: ColorRect
var period_lbl: Label
var title_lbl: Label
var subtitle_lbl: Label
var img_rect: TextureRect
var year_lbl: Label
var caption_lbl: Label
var body_lbl: Label
var timeline_lbl: Label
var quote_lbl: Label
var dots_lbl: Label
var prev_btn: Button
var next_btn: Button
var cont_btn: Button

func _ready() -> void:
\tlayer = 42
\t_build_ui()
\tvisible = false

func _build_ui() -> void:
\troot_bg = ColorRect.new()
\troot_bg.color = Color(0.031, 0.027, 0.024, 0.96)
\troot_bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\tadd_child(root_bg)

\tvar card := PanelContainer.new()
\tcard.anchor_left = 0.08
\tcard.anchor_right = 0.92
\tcard.anchor_top = 0.06
\tcard.anchor_bottom = 0.94
\tcard.add_theme_stylebox_override("panel", UiTheme.make_style(Color(0.065, 0.055, 0.048, 0.99), UiTheme.COL_GOLD, 2, 24, 18, 2))
\troot_bg.add_child(card)

\tvar main_v := VBoxContainer.new()
\tmain_v.add_theme_constant_override("separation", 10)
\tcard.add_child(main_v)

\tperiod_lbl = Label.new()
\tperiod_lbl.add_theme_font_size_override("font_size", 11)
\tperiod_lbl.add_theme_color_override("font_color", UiTheme.COL_GOLD)
\tmain_v.add_child(period_lbl)

\ttitle_lbl = Label.new()
\ttitle_lbl.add_theme_font_size_override("font_size", 22)
\ttitle_lbl.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\ttitle_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tmain_v.add_child(title_lbl)

\tsubtitle_lbl = Label.new()
\tsubtitle_lbl.add_theme_font_size_override("font_size", 12)
\tsubtitle_lbl.add_theme_color_override("font_color", UiTheme.COL_MUTED)
\tsubtitle_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tmain_v.add_child(subtitle_lbl)

\tvar scroll := ScrollContainer.new()
\tscroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
\tmain_v.add_child(scroll)

\tvar content_v := VBoxContainer.new()
\tcontent_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tcontent_v.add_theme_constant_override("separation", 10)
\tscroll.add_child(content_v)

\tvar img_frame := PanelContainer.new()
\timg_frame.add_theme_stylebox_override("panel", UiTheme.make_style(Color(0.043, 0.039, 0.035, 1.0), Color(0.831, 0.608, 0.259, 0.45), 1, 6, 6, 2))
\tcontent_v.add_child(img_frame)

\timg_rect = TextureRect.new()
\timg_rect.custom_minimum_size = Vector2(0, 230)
\timg_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
\timg_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
\timg_frame.add_child(img_rect)

\tvar meta_h := HBoxContainer.new()
\tmeta_h.add_theme_constant_override("separation", 10)
\tcontent_v.add_child(meta_h)
\tyear_lbl = Label.new()
\tyear_lbl.add_theme_font_size_override("font_size", 12)
\tyear_lbl.add_theme_color_override("font_color", UiTheme.COL_GOLD_LIGHT)
\tmeta_h.add_child(year_lbl)
\tcaption_lbl = Label.new()
\tcaption_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tcaption_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tcaption_lbl.add_theme_font_size_override("font_size", 12)
\tcaption_lbl.add_theme_color_override("font_color", UiTheme.COL_MUTED)
\tmeta_h.add_child(caption_lbl)

\tbody_lbl = Label.new()
\tbody_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tbody_lbl.add_theme_font_size_override("font_size", 14)
\tbody_lbl.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\tcontent_v.add_child(body_lbl)

\ttimeline_lbl = Label.new()
\ttimeline_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\ttimeline_lbl.add_theme_font_size_override("font_size", 12)
\ttimeline_lbl.add_theme_color_override("font_color", UiTheme.COL_GOLD)
\tcontent_v.add_child(timeline_lbl)

\tquote_lbl = Label.new()
\tquote_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tquote_lbl.add_theme_font_size_override("font_size", 13)
\tquote_lbl.add_theme_color_override("font_color", UiTheme.COL_GOLD_LIGHT)
\tcontent_v.add_child(quote_lbl)

\tvar foot := HBoxContainer.new()
\tfoot.add_theme_constant_override("separation", 10)
\tmain_v.add_child(foot)

\tprev_btn = Button.new()
\tprev_btn.focus_mode = Control.FOCUS_NONE
\tprev_btn.text = "← Ảnh trước"
\tUiTheme.style_button(prev_btn, "ghost", 12)
\tprev_btn.pressed.connect(_on_prev)
\tfoot.add_child(prev_btn)

\tdots_lbl = Label.new()
\tdots_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tdots_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
\tdots_lbl.add_theme_font_size_override("font_size", 13)
\tdots_lbl.add_theme_color_override("font_color", UiTheme.COL_GOLD)
\tfoot.add_child(dots_lbl)

\tnext_btn = Button.new()
\tnext_btn.focus_mode = Control.FOCUS_NONE
\tnext_btn.text = "Ảnh tiếp →"
\tUiTheme.style_button(next_btn, "gold", 12)
\tnext_btn.pressed.connect(_on_next)
\tfoot.add_child(next_btn)

\tcont_btn = Button.new()
\tcont_btn.focus_mode = Control.FOCUS_NONE
\tcont_btn.text = "Tiếp tục hành trình →"
\tUiTheme.style_button(cont_btn, "primary", 13)
\tcont_btn.pressed.connect(_on_continue)
\tfoot.add_child(cont_btn)

func open_chapter(chapter_num: int) -> void:
\tcurrent_chapter = clampi(chapter_num, 1, 3)
\tslide_index = 0
\tis_open = true
\tvisible = true
\t_render_slide()
\tSoundEngine.play_sfx("paper")

func close_view() -> void:
\tis_open = false
\tvisible = false

func _on_prev() -> void:
\tif slide_index > 0:
\t\tslide_index -= 1
\t\t_render_slide()
\t\tSoundEngine.play_sfx("paper")

func _on_next() -> void:
\tvar entry: Dictionary = HISTORY_DATA.get(current_chapter, HISTORY_DATA[1])
\tvar slides: Array = entry.get("slides", [])
\tif slide_index < slides.size() - 1:
\t\tslide_index += 1
\t\t_render_slide()
\t\tSoundEngine.play_sfx("paper")

func _on_continue() -> void:
\tSoundEngine.play_sfx("ui_click")
\tvar done_ch: int = current_chapter
\tis_open = false
\tvisible = false
\thistory_closed.emit(done_ch)

func _input(event: InputEvent) -> void:
\tif not is_open:
\t\treturn
\tif event is InputEventKey and event.pressed and not event.echo:
\t\tvar code: Key = event.physical_keycode
\t\tif code == KEY_LEFT:
\t\t\tget_viewport().set_input_as_handled()
\t\t\t_on_prev()
\t\telif code == KEY_RIGHT:
\t\t\tget_viewport().set_input_as_handled()
\t\t\t_on_next()
\t\telif code == KEY_ENTER or code == KEY_SPACE or code == KEY_ESCAPE:
\t\t\tget_viewport().set_input_as_handled()
\t\t\t_on_continue()

func _render_slide() -> void:
\tvar entry: Dictionary = HISTORY_DATA.get(current_chapter, HISTORY_DATA[1])
\tvar slides: Array = entry.get("slides", [])
\tvar slide: Dictionary = slides[clampi(slide_index, 0, maxi(0, slides.size() - 1))] if not slides.is_empty() else {}
\tperiod_lbl.text = str(entry.get("period", ""))
\ttitle_lbl.text = str(entry.get("title", ""))
\tsubtitle_lbl.text = str(entry.get("subtitle", ""))
\tyear_lbl.text = "[%s]" % str(slide.get("year", ""))
\tcaption_lbl.text = str(slide.get("caption", ""))
\tbody_lbl.text = str(slide.get("text", ""))
\tvar tl_lines: PackedStringArray = PackedStringArray()
\ttl_lines.append("DÒNG THỜI GIAN:")
\tfor row_t in entry.get("timeline", []):
\t\ttl_lines.append("• " + str(row_t))
\ttimeline_lbl.text = "\\n".join(tl_lines)
\tquote_lbl.text = "\\"" + str(entry.get("quote", "")) + "\\""
\tvar img_path: String = str(slide.get("img", ""))
\timg_rect.texture = UiTheme.load_tex(img_path) if img_path != "" else null
\tdots_lbl.text = "Hình %d / %d" % [slide_index + 1, maxi(1, slides.size())]
\tprev_btn.disabled = (slide_index <= 0)
\tnext_btn.disabled = (slide_index >= slides.size() - 1)
\tcont_btn.text = "Xem kết thúc hành trình →" if current_chapter == 3 else "Tiếp tục Chương %d →" % (current_chapter + 1)
`;
}

