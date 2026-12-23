import JSZip from 'jszip';
import { ARCHIVE_DOCS, HIDDEN_SECRETS, INVENTORY_CATALOG } from '../data/archive';
import { ROOMS } from '../data/chapters';
import { ENCOUNTERS } from '../data/encounters';
import { GameStateSnapshot, RoomId } from '../types/game';
import {
  buildChapterHistoryUiGd,
  buildCinematicUiGd,
  buildDialogueUiGd,
  buildHudUiGd,
  buildRouteMapUiGd,
  buildSoundEngineGd,
  buildTitleDioramaGd,
} from './godotParityScripts';
import { addAllTexturesToZip, ROOM_ORDER } from './texturePackExporter';

export const GODOT_PROJECT_FILENAME = 'ngon-lua-duoi-tro-tan-godot4.zip';

const HISTORY_IMAGE_FILES = [
  'history_ch1_leaflets.jpg',
  'history_ch1_press.jpg',
  'history_ch2_mobilize.jpg',
  'history_ch2_rally.jpg',
  'history_ch3_palace.jpg',
  'history_ch3_badinh.jpg',
];

function buildProjectGodot(): string {
  return `; Engine configuration file.
; Generated directly from Ngon Lua Duoi Tro Tan (Ha Noi, 1945)

config_version=5

[application]

config/name="Ngọn Lửa Dưới Tro Tàn (Hà Nội, 1945)"
config/description="Phiên bản Godot 4.7 đầy đủ 15 bản đồ, màn hình chính động, lộ trình chuyển cảnh, 3 cắt cảnh lịch sử, trang sử sau mỗi chương, giao diện khắc gỗ, hội thoại ẩn tab trống, minimap tròn sương mù, sương mù đêm shader tròn và trọn bộ tài nguyên."
run/main_scene="res://scenes/main.tscn"
config/features=PackedStringArray("4.7", "GL Compatibility")

[autoload]

GameState="*res://scripts/game_state.gd"
SoundEngine="*res://scripts/sound_engine.gd"

[display]

window/size/viewport_width=1280
window/size/viewport_height=720
window/stretch/mode="canvas_items"
window/stretch/aspect="expand"

[rendering]

renderer/rendering_method="gl_compatibility"
renderer/rendering_method.mobile="gl_compatibility"
environment/defaults/default_clear_color=Color(0.043, 0.039, 0.035, 1)
textures/canvas_textures/default_texture_filter=1
`;
}

function buildMainTscn(): string {
  return `[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://scripts/main.gd" id="1_main"]

[node name="Main" type="Node2D"]
script = ExtResource("1_main")
`;
}

function buildRoomTscn(roomId: RoomId, title: string): string {
  const safeName = roomId.replace(/[^a-zA-Z0-9_]/g, '_');
  return `[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://scripts/room_controller.gd" id="1_room"]

; ${title}
[node name="${safeName}" type="Node2D"]
script = ExtResource("1_room")
room_id = "${roomId}"
standalone_preview = true
`;
}

function buildUiThemeGd(): string {
  return `extends RefCounted

const COL_INK := Color(0.043, 0.039, 0.035, 1.0)
const COL_PANEL := Color(0.075, 0.067, 0.059, 0.95)
const COL_CARD := Color(0.090, 0.078, 0.067, 1.0)
const COL_PAPER := Color(0.918, 0.886, 0.816, 1.0)
const COL_MUTED := Color(0.620, 0.576, 0.510, 1.0)
const COL_GOLD := Color(0.831, 0.608, 0.259, 1.0)
const COL_GOLD_LIGHT := Color(0.910, 0.773, 0.278, 1.0)
const COL_CRIMSON := Color(0.722, 0.145, 0.118, 1.0)
const COL_CRIMSON_LIGHT := Color(0.839, 0.204, 0.165, 1.0)
const COL_CRIMSON_DARK := Color(0.553, 0.102, 0.078, 1.0)
const COL_OK := Color(0.373, 0.612, 0.349, 1.0)

static var _tex_cache: Dictionary = {}

static func load_tex(path: String) -> Texture2D:
\tif _tex_cache.has(path):
\t\tvar cached: Variant = _tex_cache[path]
\t\treturn cached if cached is Texture2D else null
\tvar tex: Texture2D = null
\tif ResourceLoader.exists(path):
\t\tvar res: Resource = load(path)
\t\tif res is Texture2D:
\t\t\ttex = res
\tif tex == null:
\t\tvar abs_path: String = ProjectSettings.globalize_path(path)
\t\tif FileAccess.file_exists(abs_path):
\t\t\tvar img := Image.new()
\t\t\tvar err: int = ERR_FILE_CORRUPT
\t\t\tif path.to_lower().ends_with(".svg"):
\t\t\t\tvar bytes: PackedByteArray = FileAccess.get_file_as_bytes(abs_path)
\t\t\t\tif not bytes.is_empty():
\t\t\t\t\terr = img.load_svg_from_buffer(bytes)
\t\t\telse:
\t\t\t\terr = img.load(abs_path)
\t\t\tif err == OK and not img.is_empty():
\t\t\t\ttex = ImageTexture.create_from_image(img)
\t_tex_cache[path] = tex
\treturn tex

static func make_style(bg: Color, border: Color, border_w: int = 1, pad_h: int = 14, pad_v: int = 10, radius: int = 2) -> StyleBoxFlat:
\tvar sb := StyleBoxFlat.new()
\tsb.bg_color = bg
\tsb.border_color = border
\tsb.set_border_width_all(border_w)
\tsb.set_corner_radius_all(radius)
\tsb.content_margin_left = pad_h
\tsb.content_margin_right = pad_h
\tsb.content_margin_top = pad_v
\tsb.content_margin_bottom = pad_v
\treturn sb

static func style_button(btn: Button, variant: String = "default", font_size: int = 13) -> void:
\tvar n_bg: Color = Color(0.11, 0.098, 0.086, 0.96)
\tvar n_bd: Color = Color(0.92, 0.89, 0.82, 0.30)
\tvar h_bg: Color = Color(0.17, 0.145, 0.125, 0.98)
\tvar h_bd: Color = COL_GOLD
\tvar p_bg: Color = Color(0.24, 0.19, 0.14, 1.0)
\tvar fg: Color = COL_PAPER
\tvar bw: int = 1
\tvar pad_h: int = 12
\tvar pad_v: int = 7

\tif variant == "primary":
\t\tn_bg = COL_CRIMSON
\t\tn_bd = COL_CRIMSON_LIGHT
\t\th_bg = COL_CRIMSON_LIGHT
\t\th_bd = COL_PAPER
\t\tp_bg = COL_CRIMSON_DARK
\telif variant == "gold":
\t\tn_bg = Color(0.18, 0.14, 0.09, 0.96)
\t\tn_bd = COL_GOLD
\t\th_bg = Color(0.28, 0.21, 0.11, 0.98)
\t\th_bd = COL_GOLD_LIGHT
\t\tfg = COL_GOLD_LIGHT
\telif variant == "ghost":
\t\tn_bg = Color(0.06, 0.055, 0.048, 0.72)
\t\tn_bd = Color(0.92, 0.89, 0.82, 0.18)
\t\th_bg = Color(0.16, 0.13, 0.11, 0.92)
\t\th_bd = COL_GOLD
\t\tfg = COL_MUTED
\telif variant == "active":
\t\tn_bg = Color(0.45, 0.12, 0.10, 0.96)
\t\tn_bd = COL_CRIMSON_LIGHT
\t\th_bg = Color(0.55, 0.15, 0.12, 0.98)
\t\th_bd = COL_GOLD_LIGHT
\telif variant == "frameless":
\t\tn_bg = Color(0.0, 0.0, 0.0, 0.0)
\t\tn_bd = Color(0.0, 0.0, 0.0, 0.0)
\t\th_bg = Color(0.722, 0.145, 0.118, 0.24)
\t\th_bd = Color(0.918, 0.886, 0.816, 0.22)
\t\tp_bg = Color(0.722, 0.145, 0.118, 0.40)
\t\tfg = Color(0.918, 0.886, 0.816, 0.86)
\t\tbw = 0
\t\tpad_h = 10
\t\tpad_v = 8
\telif variant == "frameless_primary":
\t\tvar fp_n := make_style(Color(0.0, 0.0, 0.0, 0.0), COL_CRIMSON, 0, 14, 8, 0)
\t\tfp_n.border_width_left = 6
\t\tvar fp_h := make_style(COL_CRIMSON, COL_PAPER, 0, 14, 8, 0)
\t\tfp_h.border_width_left = 6
\t\tvar fp_p := make_style(COL_CRIMSON_DARK, COL_GOLD_LIGHT, 0, 14, 8, 0)
\t\tfp_p.border_width_left = 6
\t\tvar fp_d := make_style(Color(0.0, 0.0, 0.0, 0.0), Color(0.62, 0.58, 0.51, 0.30), 0, 14, 8, 0)
\t\tfp_d.border_width_left = 4
\t\tbtn.add_theme_stylebox_override("normal", fp_n)
\t\tbtn.add_theme_stylebox_override("hover", fp_h)
\t\tbtn.add_theme_stylebox_override("pressed", fp_p)
\t\tbtn.add_theme_stylebox_override("focus", fp_h)
\t\tbtn.add_theme_stylebox_override("disabled", fp_d)
\t\tbtn.add_theme_color_override("font_color", COL_PAPER)
\t\tbtn.add_theme_color_override("font_hover_color", COL_PAPER)
\t\tbtn.add_theme_color_override("font_pressed_color", COL_GOLD_LIGHT)
\t\tbtn.add_theme_color_override("font_disabled_color", Color(0.62, 0.58, 0.51, 0.40))
\t\tbtn.add_theme_font_size_override("font_size", font_size)
\t\treturn

\tbtn.add_theme_stylebox_override("normal", make_style(n_bg, n_bd, bw, pad_h, pad_v, 0 if variant.begins_with("frameless") else 2))
\tbtn.add_theme_stylebox_override("hover", make_style(h_bg, h_bd, bw, pad_h, pad_v, 0 if variant.begins_with("frameless") else 2))
\tbtn.add_theme_stylebox_override("pressed", make_style(p_bg, COL_GOLD_LIGHT, bw, pad_h, pad_v, 0 if variant.begins_with("frameless") else 2))
\tbtn.add_theme_stylebox_override("focus", make_style(h_bg, COL_GOLD_LIGHT, bw, pad_h, pad_v, 0 if variant.begins_with("frameless") else 2))
\tbtn.add_theme_stylebox_override("disabled", make_style(Color(0.07, 0.065, 0.06, 0.45) if not variant.begins_with("frameless") else Color(0, 0, 0, 0), Color(0.92, 0.89, 0.82, 0.12), bw, pad_h, pad_v, 0 if variant.begins_with("frameless") else 2))
\tbtn.add_theme_color_override("font_color", fg)
\tbtn.add_theme_color_override("font_hover_color", COL_PAPER)
\tbtn.add_theme_color_override("font_pressed_color", COL_GOLD_LIGHT)
\tbtn.add_theme_color_override("font_disabled_color", Color(0.62, 0.58, 0.51, 0.40))
\tbtn.add_theme_font_size_override("font_size", font_size)

static func style_line_edit(le: LineEdit) -> void:
\tle.add_theme_stylebox_override("normal", make_style(COL_CARD, Color(0.92, 0.89, 0.82, 0.35), 1, 12, 8, 2))
\tle.add_theme_stylebox_override("focus", make_style(COL_CARD, COL_GOLD, 2, 12, 8, 2))
\tle.add_theme_color_override("font_color", COL_PAPER)
\tle.add_theme_color_override("font_placeholder_color", COL_MUTED)
\tle.add_theme_color_override("caret_color", COL_GOLD)

static func style_progress_bar(bar: ProgressBar, fill_col: Color, bg_col: Color = Color(0.14, 0.12, 0.10, 0.95), border_col: Color = Color(0.92, 0.89, 0.82, 0.25)) -> void:
\tvar bg := StyleBoxFlat.new()
\tbg.bg_color = bg_col
\tbg.border_color = border_col
\tbg.set_border_width_all(1)
\tvar fill := StyleBoxFlat.new()
\tfill.bg_color = fill_col
\tbar.add_theme_stylebox_override("background", bg)
\tbar.add_theme_stylebox_override("fill", fill)
`;
}

function buildGameStateGd(): string {
  return `extends Node

signal state_changed
signal settings_changed
signal toast_requested(message: String)
signal encounter_requested(encounter_id: String)
signal room_change_requested(room_id: String, spawn: Vector2)
signal transition_requested(from_id: String, to_id: String, interlude: Dictionary)
signal cinematic_requested(seq_id: String)
signal noise_alert_requested(pos: Vector2, message: String)
signal game_over_requested(reason: Dictionary)
signal ending_requested

const ROOM_ORDER: Array[String] = [
\t"ch1_gac_tro",
\t"ch1_pho_dem",
\t"ch1_ngo_cho",
\t"ch2_rap_hat",
\t"ch2_pho_noi_thanh",
\t"ch2_xuong_may",
\t"ch2_cho_hom",
\t"ch2_truong_hoc",
\t"ch2_nha_hat_lon",
\t"ch3_xuat_quan",
\t"ch3_trang_tien",
\t"ch3_bao_an_binh",
\t"ch3_phu_kham_sai",
\t"ch3_dem_19_8",
\t"ch3_ba_dinh",
]

const CH1_DEFAULT_FLAGS: Dictionary = {
\t"talkedChiHanhCh1": false,
\t"tookLeafletsCh1": false,
\t"postedWalls": [],
\t"sharedTaroCh1": false,
\t"talkedBaTuCh1": false,
\t"talkedNewsboyCh1": false,
\t"passedWatcherCh1": false,
\t"passedCheckpointCh1": false,
\t"printerUnlockedCh1": false,
\t"sideQuest_SabotageInProgress": false,
\t"sideQuest_SabotageDone": false,
}

const CH2_DEFAULT_FLAGS: Dictionary = {
\t"heardSpeakerCh2": false,
\t"briefedCh2": false,
\t"persuadedFactory": false,
\t"persuadedMarket": false,
\t"persuadedSchool": false,
\t"heartbeatDoneCh2": false,
\t"sideQuest_CourierRescued": false,
\t"sideQuest_FoodDonated": false,
\t"sideQuest_CipherSolved": false,
}

const CH3_DEFAULT_FLAGS: Dictionary = {
\t"joinedColumnCh3": false,
\t"tookFlagCh3": false,
\t"helpedChildCh3": false,
\t"checkedChildCh3": false,
\t"passedBarracksCh3": false,
\t"raisedFlagPalaceCh3": false,
\t"nightTransitionSeenCh3": false,
\t"talkedBaDinhReunions": [],
}

const CHAPTER_RUMORS: Dictionary = {
\t1: [
\t\t"Tin đồn phố cũ: Lính Nhật vừa siết giới nghiêm, tăng cường kiểm tra giấy tờ quanh Hàng Phèn.",
\t\t"Người qua đường khẽ nhắc: Chốt gác đầu ngõ vừa đổi ca — hãy nấp bóng tối khi đèn pin quét.",
\t\t"Tin ngầm từ ngõ chợ: Có người vừa dán truyền đơn Việt Minh gần tháp đồng hồ trước giờ tuần tra.",
\t],
\t2: [
\t\t"Tin nóng khắp phố: Nhật Bản đã đầu hàng Đồng minh! Khí thế chuẩn bị khởi nghĩa dâng cao từng giờ.",
\t\t"Tiểu thương Chợ Hôm rỉ tai: Chiều 17/8 có cuộc mít tinh lớn trước Quảng trường Nhà hát Lớn.",
\t\t"Tin từ xưởng máy: Công nhân và sinh viên đang hẹn nhau cùng xuống đường đúng hiệu lệnh.",
\t],
\t3: [
\t\t"Tin Tổng khởi nghĩa 19/8: Hàng vạn đồng bào đang rầm rập tiến về Trại Bảo an binh và Phủ Khâm sai!",
\t\t"Cán bộ truyền tin: Hãy giữ vững đội ngũ và cờ đỏ sao vàng hướng tới ngày Tuyên ngôn Ba Đình 2/9.",
\t\t"Khắp phố Tràng Tiền vang tin vui: Chính quyền cách mạng đã làm chủ nhiều công sở trọng yếu.",
\t],
}

var rooms: Dictionary = {}
var encounters: Dictionary = {}
var archive_docs: Array = []
var hidden_secrets: Array = []
var inventory_catalog: Dictionary = {}

var player_name: String = "Minh"
var gender: String = "nam"
var chapter: int = 1
var room_id: String = "ch1_gac_tro"
var player_pos: Vector2 = Vector2(240, 280)
var leaflets_remaining: int = 0
var caught_count: int = 0
var total_defeats: int = 0
var free_roam_mode: bool = false
var visited_rooms: Array = ["ch1_gac_tro"]
var unlocked_docs: Array = ["doc_01", "doc_02"]
var found_secrets: Array = []
var inventory_ids: Array = ["item_id_card", "item_taro"]
var flags: Dictionary = {}
var npc_moods: Dictionary = {}
var last_save_label: String = "Gác trọ Phố Hàng Phèn"

var global_docs: Array = ["doc_01", "doc_02"]
var global_secrets: Array = []
var global_defeats: int = 0

var night_gamma: float = 0.85
var text_speed: String = "vua"
var sfx_enabled: bool = true
var sfx_volume: float = 0.85
var bgm_enabled: bool = true
var bgm_volume: float = 0.48
var whisper_enabled: bool = true
var whisper_volume: float = 0.72
var touch_controls_enabled: bool = false
var device_selected: bool = false

var checkpoint: Dictionary = {}

func _ready() -> void:
\t_load_all_data()
\t_load_settings()
\t_load_global_archive()
\treset_flags()
\t_capture_checkpoint()

func _load_json(path: String) -> Variant:
\tif not FileAccess.file_exists(path):
\t\tpush_error("Khong tim thay file du lieu: " + path)
\t\treturn null
\tvar f: FileAccess = FileAccess.open(path, FileAccess.READ)
\tif f == null:
\t\tpush_error("Khong mo duoc file: " + path)
\t\treturn null
\tvar text: String = f.get_as_text()
\tf.close()
\tvar json := JSON.new()
\tvar err: int = json.parse(text)
\tif err != OK:
\t\tpush_error("Loi parse JSON %s (line %d): %s" % [path, json.get_error_line(), json.get_error_message()])
\t\treturn null
\treturn json.data

func _load_all_data() -> void:
\tvar r_data: Variant = _load_json("res://data/rooms.json")
\tif r_data is Dictionary:
\t\trooms = r_data
\telse:
\t\tpush_error("Du lieu rooms.json khong hop le!")
\tvar e_data: Variant = _load_json("res://data/encounters.json")
\tif e_data is Dictionary:
\t\tencounters = e_data
\telse:
\t\tpush_error("Du lieu encounters.json khong hop le!")
\tvar a_data: Variant = _load_json("res://data/archive.json")
\tif a_data is Dictionary:
\t\tvar raw_docs: Variant = a_data.get("docs", [])
\t\tvar raw_secs: Variant = a_data.get("secrets", [])
\t\tvar raw_inv: Variant = a_data.get("inventory", {})
\t\tarchive_docs = raw_docs if raw_docs is Array else []
\t\thidden_secrets = raw_secs if raw_secs is Array else []
\t\tinventory_catalog = raw_inv if raw_inv is Dictionary else {}

func _load_settings() -> void:
\tif FileAccess.file_exists("user://settings.json"):
\t\tvar s: Variant = _load_json("user://settings.json")
\t\tif s is Dictionary:
\t\t\tnight_gamma = clampf(float(s.get("nightGamma", 0.85)), 0.55, 1.25)
\t\t\tvar spd: String = str(s.get("textSpeed", "vua"))
\t\t\tif spd in ["cham", "vua", "nhanh", "ngay"]:
\t\t\t\ttext_speed = spd
\t\t\tsfx_enabled = bool(s.get("sfxEnabled", true))
\t\t\tsfx_volume = clampf(float(s.get("sfxVolume", 0.85)), 0.0, 1.0)
\t\t\tbgm_enabled = bool(s.get("bgmEnabled", true))
\t\t\tbgm_volume = clampf(float(s.get("bgmVolume", 0.48)), 0.0, 1.0)
\t\t\twhisper_enabled = bool(s.get("whisperEnabled", true))
\t\t\twhisper_volume = clampf(float(s.get("whisperVolume", 0.72)), 0.0, 1.0)
\t\t\ttouch_controls_enabled = bool(s.get("touchControlsEnabled", false))
\t\t\tdevice_selected = bool(s.get("deviceSelected", false))

func save_settings() -> void:
\tnight_gamma = clampf(night_gamma, 0.55, 1.25)
\tsfx_volume = clampf(sfx_volume, 0.0, 1.0)
\tbgm_volume = clampf(bgm_volume, 0.0, 1.0)
\twhisper_volume = clampf(whisper_volume, 0.0, 1.0)
\tvar payload := {
\t\t"nightGamma": night_gamma,
\t\t"textSpeed": text_speed,
\t\t"sfxEnabled": sfx_enabled,
\t\t"sfxVolume": sfx_volume,
\t\t"bgmEnabled": bgm_enabled,
\t\t"bgmVolume": bgm_volume,
\t\t"whisperEnabled": whisper_enabled,
\t\t"whisperVolume": whisper_volume,
\t\t"touchControlsEnabled": touch_controls_enabled,
\t\t"deviceSelected": device_selected,
\t}
\tvar f: FileAccess = FileAccess.open("user://settings.json", FileAccess.WRITE)
\tif f != null:
\t\tf.store_string(JSON.stringify(payload, "\\t"))
\t\tf.close()
\tsettings_changed.emit()

func get_text_delay_ms(speed: String) -> int:
\tmatch speed:
\t\t"cham": return 38
\t\t"vua": return 22
\t\t"nhanh": return 10
\t\t"ngay": return 0
\t\t_: return 22

func evaluate_knock_pattern(intervals_ms: Array) -> Dictionary:
\t# Exact parity with stealth.ts evaluateKnockPattern (6 knocks -> 5 intervals [g1, g2, g3, g4, g5])
\tif intervals_ms.size() != 5:
\t\treturn {"valid": false, "reason": "Cần gõ đúng 6 tiếng theo nhịp (3 chậm, 2 nhanh, nghỉ, 1 nhẹ)."}
\tvar g1: float = float(intervals_ms[0])
\tvar g2: float = float(intervals_ms[1])
\tvar g4: float = float(intervals_ms[3])
\tvar g5: float = float(intervals_ms[4])
\tif g1 < 280.0 or g2 < 280.0:
\t\treturn {"valid": false, "reason": "Ba tiếng đầu phải gõ chậm rãi, cách nhịp rõ ràng."}
\tif g4 > 320.0:
\t\treturn {"valid": false, "reason": "Hai tiếng giữa phải gõ nhanh liền nhau."}
\tif g5 < 420.0:
\t\treturn {"valid": false, "reason": "Phải dừng một nhịp rõ trước tiếng gõ nhẹ cuối cùng."}
\treturn {"valid": true}

func get_transition_interlude(from_id: String, to_id: String) -> Dictionary:
\tif from_id == "ch1_ngo_cho" and to_id == "ch2_rap_hat":
\t\treturn {
\t\t\t"dateTitle": "Đêm 15/8/1945",
\t\t\t"heading": "Tin Nhật đầu hàng bay về Hà Nội",
\t\t\t"quote": "Những tờ truyền đơn giấy bản từ Phố cũ đã gieo mầm cho thời cơ ngàn năm có một.",
\t\t}
\telif from_id == "ch2_nha_hat_lon" and to_id == "ch3_xuat_quan":
\t\treturn {
\t\t\t"dateTitle": "Sáng 19/8/1945",
\t\t\t"heading": "Cờ đỏ ngập trời ngày Tổng khởi nghĩa",
\t\t\t"quote": "Từ ánh đèn dầu leo lét, cả Hà Nội bước ra dưới nắng thu vàng rực.",
\t\t}
\telif from_id == "ch3_dem_19_8" and to_id == "ch3_ba_dinh":
\t\treturn {
\t\t\t"dateTitle": "Sáng 2/9/1945",
\t\t\t"heading": "Năm mươi vạn đồng bào hướng về Ba Đình",
\t\t\t"quote": "Từ căn gác xép Hàng Phèn tối om, bước chân mình đã đi tới nắng thu Ba Đình.",
\t\t}
\treturn {}

func _load_global_archive() -> void:
\tif FileAccess.file_exists("user://archive.json"):
\t\tvar a: Variant = _load_json("user://archive.json")
\t\tif a is Dictionary:
\t\t\tvar gd: Variant = a.get("docs", ["doc_01", "doc_02"])
\t\t\tvar gs: Variant = a.get("secrets", [])
\t\t\tglobal_docs = gd if gd is Array else ["doc_01", "doc_02"]
\t\t\tglobal_secrets = gs if gs is Array else []
\t\t\tglobal_defeats = maxi(0, int(a.get("totalDefeats", 0)))

func _save_global_archive() -> void:
\tvar f: FileAccess = FileAccess.open("user://archive.json", FileAccess.WRITE)
\tif f != null:
\t\tf.store_string(JSON.stringify({"docs": global_docs, "secrets": global_secrets, "totalDefeats": global_defeats}, "\\t"))
\t\tf.close()

func _sync_global_archive() -> void:
\tvar changed: bool = false
\tfor d in unlocked_docs:
\t\tif not global_docs.has(d):
\t\t\tglobal_docs.append(d)
\t\t\tchanged = true
\tfor s in found_secrets:
\t\tif not global_secrets.has(s):
\t\t\tglobal_secrets.append(s)
\t\t\tchanged = true
\tif changed:
\t\t_save_global_archive()

func get_chapter_flags(ch: int) -> Dictionary:
\tvar base: Dictionary = CH1_DEFAULT_FLAGS if ch == 1 else (CH2_DEFAULT_FLAGS if ch == 2 else CH3_DEFAULT_FLAGS)
\treturn base.duplicate(true)

func sync_inventory_with_flags() -> void:
\tif bool(flags.get("tookLeafletsCh1", false)) and not inventory_ids.has("item_leaflets"):
\t\tinventory_ids.append("item_leaflets")
\tif bool(flags.get("tookFlagCh3", false)) and not inventory_ids.has("item_flag"):
\t\tinventory_ids.append("item_flag")

func reset_flags() -> void:
\tflags = {}
\tfor ch in [1, 2, 3]:
\t\tvar cf: Dictionary = get_chapter_flags(ch)
\t\tfor k in cf.keys():
\t\t\tvar val: Variant = cf[k]
\t\t\tflags[k] = val.duplicate() if val is Array else val
\tnpc_moods = {}

func set_npc_mood(npc_id: String, mood: String) -> void:
\tif npc_id != "" and mood != "":
\t\tnpc_moods[npc_id] = mood
\t\tstate_changed.emit()

func get_npc_mood(npc_id: String, fallback: String = "") -> String:
\tif npc_moods.has(npc_id):
\t\treturn str(npc_moods[npc_id])
\treturn fallback

func get_effective_night_gamma() -> float:
\tvar offset: float = -0.05 if chapter == 2 else (-0.10 if chapter == 3 else 0.0)
\treturn clampf(night_gamma + offset, 0.55, 1.25)

func get_chapter_rumor(ch: int, idx: int) -> String:
\tvar pool_v: Variant = CHAPTER_RUMORS.get(ch, CHAPTER_RUMORS[1])
\tvar pool: Array = pool_v if pool_v is Array else CHAPTER_RUMORS[1]
\tif pool.is_empty():
\t\treturn ""
\treturn str(pool[posmod(idx, pool.size())])

func is_crowded_room(id: String) -> bool:
\treturn id in ["ch2_rap_hat", "ch2_pho_noi_thanh", "ch2_cho_hom", "ch2_truong_hoc", "ch2_nha_hat_lon", "ch3_xuat_quan", "ch3_trang_tien", "ch3_bao_an_binh", "ch3_phu_kham_sai", "ch3_dem_19_8", "ch3_ba_dinh"]

func _serialize_state() -> Dictionary:
\treturn {
\t\t"playerName": player_name,
\t\t"gender": gender,
\t\t"chapter": chapter,
\t\t"roomId": room_id,
\t\t"playerPos": {"x": player_pos.x, "y": player_pos.y},
\t\t"leafletsRemaining": leaflets_remaining,
\t\t"caughtCount": caught_count,
\t\t"totalDefeats": total_defeats,
\t\t"freeRoamMode": free_roam_mode,
\t\t"visitedRooms": visited_rooms.duplicate(),
\t\t"unlockedDocs": unlocked_docs.duplicate(),
\t\t"foundSecrets": found_secrets.duplicate(),
\t\t"inventoryIds": inventory_ids.duplicate(),
\t\t"flags": flags.duplicate(true),
\t\t"npcMoods": npc_moods.duplicate(true),
\t\t"lastSaveLabel": last_save_label,
\t\t"savedAt": Time.get_datetime_string_from_system(false, true),
\t}

func _apply_state_dict(d: Dictionary) -> void:
\tplayer_name = str(d.get("playerName", "Minh"))
\tgender = "nu" if str(d.get("gender", "nam")) == "nu" else "nam"
\tchapter = int(d.get("chapter", 1))
\troom_id = str(d.get("roomId", "ch1_gac_tro"))
\tvar sp_raw: Variant = d.get("playerPos", {"x": 240, "y": 280})
\tvar sp: Dictionary = sp_raw if sp_raw is Dictionary else {"x": 240, "y": 280}
\tplayer_pos = Vector2(float(sp.get("x", 240)), float(sp.get("y", 280)))
\tleaflets_remaining = int(d.get("leafletsRemaining", 0))
\tcaught_count = mini(2, maxi(0, int(d.get("caughtCount", 0))))
\ttotal_defeats = maxi(0, int(d.get("totalDefeats", 0)))
\tfree_roam_mode = bool(d.get("freeRoamMode", false))
\tvar vr_raw: Variant = d.get("visitedRooms", [room_id])
\tvisited_rooms = vr_raw.duplicate() if vr_raw is Array else [room_id]
\tvar ud_raw: Variant = d.get("unlockedDocs", ["doc_01", "doc_02"])
\tunlocked_docs = ud_raw.duplicate() if ud_raw is Array else ["doc_01", "doc_02"]
\tvar fs_raw: Variant = d.get("foundSecrets", [])
\tfound_secrets = fs_raw.duplicate() if fs_raw is Array else []
\tvar inv_raw: Variant = d.get("inventoryIds", ["item_id_card", "item_taro"])
\tinventory_ids = inv_raw.duplicate() if inv_raw is Array else ["item_id_card", "item_taro"]
\treset_flags()
\tvar saved_flags: Variant = d.get("flags", {})
\tif saved_flags is Dictionary:
\t\tfor k in saved_flags.keys():
\t\t\tflags[k] = saved_flags[k]
\tsync_inventory_with_flags()
\tvar saved_moods: Variant = d.get("npcMoods", {})
\tif saved_moods is Dictionary:
\t\tnpc_moods = saved_moods.duplicate(true)
\tlast_save_label = str(d.get("lastSaveLabel", room_id))
\t_sync_global_archive()

func _capture_checkpoint() -> void:
\tcheckpoint = _serialize_state()

func restore_checkpoint() -> void:
\tif checkpoint.is_empty():
\t\tstart_new_game(player_name, gender)
\telse:
\t\t_apply_state_dict(checkpoint)
\t\tcaught_count = 0
\t\tstate_changed.emit()
\troom_change_requested.emit(room_id, player_pos)
\ttoast_requested.emit("Đã quay lại điểm lưu gần nhất.")

func start_new_game(new_name: String, new_gender: String) -> void:
\tplayer_name = new_name.strip_edges() if new_name.strip_edges() != "" else "Minh"
\tgender = "nu" if new_gender == "nu" else "nam"
\tchapter = 1
\troom_id = "ch1_gac_tro"
\tvar start_room: Dictionary = get_room(room_id)
\tvar sp_raw: Variant = start_room.get("defaultSpawn", {"x": 240, "y": 280})
\tvar sp: Dictionary = sp_raw if sp_raw is Dictionary else {"x": 240, "y": 280}
\tplayer_pos = Vector2(float(sp.get("x", 240)), float(sp.get("y", 280)))
\tleaflets_remaining = 0
\tcaught_count = 0
\tfree_roam_mode = false
\tvisited_rooms = [room_id]
\tunlocked_docs = ["doc_01", "doc_02"]
\tfound_secrets = []
\tinventory_ids = ["item_id_card", "item_taro"]
\tlast_save_label = str(start_room.get("title", "Gác trọ Phố Hàng Phèn"))
\treset_flags()
\t_capture_checkpoint()
\t_sync_global_archive()
\tstate_changed.emit()

func enter_free_roam() -> void:
\tfree_roam_mode = true
\tcaught_count = 0
\tchapter = 3
\troom_id = "ch3_ba_dinh"
\tfor rid in ROOM_ORDER:
\t\tif not visited_rooms.has(rid):
\t\t\tvisited_rooms.append(rid)
\tvar bd: Dictionary = get_room("ch3_ba_dinh")
\tvar sp_raw: Variant = bd.get("defaultSpawn", {"x": 1152, "y": 640})
\tvar sp: Dictionary = sp_raw if sp_raw is Dictionary else {"x": 1152, "y": 640}
\tplayer_pos = Vector2(float(sp.get("x", 1152)), float(sp.get("y", 640)))
\tlast_save_label = "Dạo Phố Tự Do — Hà Nội 1945"
\t_capture_checkpoint()
\tstate_changed.emit()

func jump_to_room_free_roam(target_id: String) -> void:
\tvar r: Dictionary = get_room(target_id)
\tif r.is_empty():
\t\treturn
\tfree_roam_mode = true
\tcaught_count = 0
\tvar sp_raw: Variant = r.get("defaultSpawn", {"x": 180, "y": 180})
\tvar sp: Dictionary = sp_raw if sp_raw is Dictionary else {"x": 180, "y": 180}
\tvar spawn := Vector2(float(sp.get("x", 180)), float(sp.get("y", 180)))
\troom_change_requested.emit(target_id, spawn)
\ttoast_requested.emit("Dạo Phố Tự Do: %s (%s)" % [str(r.get("title", target_id)), str(r.get("dateLabel", ""))])

func get_room(id: String) -> Dictionary:
\tif rooms.has(id):
\t\treturn rooms[id]
\treturn {}

func format_text(text: String) -> String:
\tvar is_male: bool = (gender == "nam")
\tvar out: String = text
\tout = out.replace("{name}", player_name)
\tout = out.replace("{pronoun}", "cậu" if is_male else "em")
\tout = out.replace("{Pronoun}", "Cậu" if is_male else "Em")
\tout = out.replace("{youthLabel}", "thanh niên" if is_male else "cô gái trẻ")
\tout = out.replace("{guardExcuse}", "thợ sửa ống nước ca đêm Nhà máy đèn Bờ Hồ" if is_male else "đi mua thuốc cho mẹ ho ra máu")
\tout = out.replace("{studentName}", "Anh Lâm" if is_male else "Chị Lan")
\tout = out.replace("{columnName}", "Thanh niên Cứu quốc" if is_male else "Phụ nữ Cứu quốc áo dài trắng dưới chân kỳ đài")
\treturn out

func has_flag(flag_name: String) -> bool:
\tif flag_name == "allCh2Persuaded":
\t\treturn bool(flags.get("persuadedFactory", false)) and bool(flags.get("persuadedMarket", false)) and bool(flags.get("persuadedSchool", false))
\treturn bool(flags.get(flag_name, false))

func is_door_locked(prop: Dictionary) -> bool:
\tvar req: String = str(prop.get("requiresFlag", ""))
\tif req == "":
\t\treturn false
\treturn not has_flag(req)

func is_poster_posted(wall_id: String) -> bool:
\tvar posted_raw: Variant = flags.get("postedWalls", [])
\tvar posted: Array = posted_raw if posted_raw is Array else []
\treturn posted.has(wall_id)

func get_active_objectives() -> Array:
\t# Exact 1:1 parity with stealth.ts getActiveObjectives()
\tvar list: Array = []
\tvar posted_raw: Variant = flags.get("postedWalls", [])
\tvar posted: Array = posted_raw if posted_raw is Array else []
\tif chapter == 1:
\t\tif (not bool(flags.get("talkedChiHanhCh1", false))) or (not bool(flags.get("tookLeafletsCh1", false))):
\t\t\tlist.append({"id": "ch1_brief", "label": "Nói chuyện với Chị Hạnh và lấy xấp truyền đơn ở đáy giỏ", "done": false, "progress": "", "mandatory": true})
\t\t\treturn list
\t\tvar posted_count: int = posted.size()
\t\tlist.append({"id": "ch1_posters", "label": "Dán truyền đơn kín đáo trên Phố cũ", "done": posted_count >= 5, "progress": "%d/5" % mini(posted_count, 5), "mandatory": true})
\t\tif posted_count >= 5 or room_id == "ch1_ngo_cho":
\t\t\tlist.append({"id": "ch1_printer", "label": "Tìm hiệu in kín ở ngõ chợ phía Đông và báo cáo", "done": bool(flags.get("printerUnlockedCh1", false)), "progress": "", "mandatory": true})
\t\tif bool(flags.get("printerUnlockedCh1", false)):
\t\t\tlist.append({"id": "ch1_exit", "label": "Rời ngõ chợ qua cửa \\"Về cơ sở\\" sang Chương 2", "done": false, "progress": "", "mandatory": true})
\t\treturn list
\telif chapter == 2:
\t\tvar briefed: bool = bool(flags.get("briefedCh2", false))
\t\tvar heard: bool = bool(flags.get("heardSpeakerCh2", false))
\t\tif (not briefed) or room_id == "ch2_rap_hat":
\t\t\tlist.append({"id": "ch2_speaker", "label": "Lắng nghe diễn giả Việt Minh trong rạp hát (15/8)", "done": heard, "progress": "", "mandatory": false})
\t\t\tif heard:
\t\t\t\tlist.append({"id": "ch2_brief", "label": "Gặp Chị Hạnh để nhận nhiệm vụ vận động", "done": briefed, "progress": "", "mandatory": true})
\t\tif briefed:
\t\t\tvar pf: bool = bool(flags.get("persuadedFactory", false))
\t\t\tvar pm: bool = bool(flags.get("persuadedMarket", false))
\t\t\tvar ps: bool = bool(flags.get("persuadedSchool", false))
\t\t\tlist.append({"id": "ch2_factory", "label": "Thuyết phục công nhân tại Xưởng máy", "done": pf, "progress": "✓ Xưởng máy" if pf else "Chưa xong", "mandatory": false})
\t\t\tlist.append({"id": "ch2_market", "label": "Thuyết phục tiểu thương tại Chợ Hôm", "done": pm, "progress": "✓ Chợ Hôm" if pm else "Chưa xong", "mandatory": false})
\t\t\tlist.append({"id": "ch2_school", "label": "Thuyết phục học sinh, sinh viên tại Trường học", "done": ps, "progress": "✓ Trường học" if ps else "Chưa xong", "mandatory": false})
\t\tif has_flag("allCh2Persuaded"):
\t\t\tlist.append({"id": "ch2_rally", "label": "Đến Nhà hát Lớn dự mít tinh chiều 17/8", "done": bool(flags.get("heartbeatDoneCh2", false)), "progress": "", "mandatory": true})
\t\tif bool(flags.get("heartbeatDoneCh2", false)):
\t\t\tlist.append({"id": "ch2_leave", "label": "Rời quảng trường chuẩn bị cho sáng 19/8", "done": false, "progress": "", "mandatory": true})
\t\treturn list
\telse:
\t\tif room_id == "ch3_ba_dinh":
\t\t\tvar total_reunions: int = 3 + int(bool(flags.get("sharedTaroCh1", false))) + int(bool(flags.get("helpedChildCh3", false)))
\t\t\tvar r_raw: Variant = flags.get("talkedBaDinhReunions", [])
\t\t\tvar r_arr: Array = r_raw if r_raw is Array else []
\t\t\tlist.append({"id": "ch3_bd_reunions", "label": "Hội ngộ người quen cũ trên Quảng trường (không bắt buộc)", "done": r_arr.size() >= total_reunions, "progress": "%d/%d" % [r_arr.size(), total_reunions], "mandatory": false})
\t\t\tlist.append({"id": "ch3_badinh", "label": "Vào vị trí hàng ngũ trước Lễ đài Tuyên ngôn (14:00 · 2/9)", "done": false, "progress": "", "mandatory": true})
\t\t\treturn list
\t\tlist.append({"id": "ch3_join", "label": "Gặp người phụ trách và gia nhập đoàn (19/8)", "done": bool(flags.get("joinedColumnCh3", false)), "progress": "", "mandatory": true})
\t\tif bool(flags.get("joinedColumnCh3", false)):
\t\t\tlist.append({"id": "ch3_flag", "label": "Lấy một lá cờ đỏ sao vàng ở chồng cờ", "done": bool(flags.get("tookFlagCh3", false)), "progress": "", "mandatory": true})
\t\tif bool(flags.get("tookFlagCh3", false)):
\t\t\tlist.append({"id": "ch3_barracks", "label": "Cùng đoàn tiến qua phố Tràng Tiền đến Trại Bảo an binh", "done": bool(flags.get("passedBarracksCh3", false)), "progress": "", "mandatory": true})
\t\tif bool(flags.get("passedBarracksCh3", false)):
\t\t\tlist.append({"id": "ch3_palace", "label": "Treo cờ lên cột ở Phủ Khâm sai", "done": bool(flags.get("raisedFlagPalaceCh3", false)), "progress": "", "mandatory": true})
\t\tif bool(flags.get("raisedFlagPalaceCh3", false)):
\t\t\tlist.append({"id": "ch3_night19", "label": "Đi qua phố Đêm 19/8 gặp Cậu bé bán báo & Chị Hạnh tới Ba Đình", "done": bool(flags.get("nightTransitionSeenCh3", false)), "progress": "", "mandatory": true})
\t\treturn list

func _center_prop(pr: Dictionary) -> Dictionary:
\treturn {"x": float(pr.get("x", 0)) + float(pr.get("w", 40)) * 0.5, "y": float(pr.get("y", 0)) + float(pr.get("h", 40)) * 0.5, "label": str(pr.get("label", "Mục tiêu"))}

func _find_prop_enc(props: Array, enc_id: String) -> Dictionary:
\tfor pr in props:
\t\tif pr is Dictionary and str(pr.get("encounterId", "")) == enc_id:
\t\t\treturn pr
\treturn {}

func _find_prop_kind(props: Array, kind_id: String) -> Dictionary:
\tfor pr in props:
\t\tif pr is Dictionary and str(pr.get("kind", "")) == kind_id:
\t\t\treturn pr
\treturn {}

func _find_prop_target_door(props: Array, target_room: String) -> Dictionary:
\tfor pr in props:
\t\tif pr is Dictionary and str(pr.get("kind", "")) == "door" and str(pr.get("targetRoom", "")) == target_room:
\t\t\treturn pr
\treturn {}

func get_active_objective_target(room: Dictionary) -> Dictionary:
\tif room.is_empty():
\t\treturn {}
\tvar props_v: Variant = room.get("props", [])
\tvar props: Array = props_v if props_v is Array else []
\tvar posters_v: Variant = room.get("posterSpots", [])
\tvar posters: Array = posters_v if posters_v is Array else []
\tvar cur_id: String = str(room.get("id", room_id))
\tvar fwd: Dictionary = {}
\tfor p in props:
\t\tif p is Dictionary and str(p.get("kind", "")) == "door":
\t\t\tif str(p.get("doorRole", "")) == "forward":
\t\t\t\tfwd = p
\t\t\t\tbreak
\t\t\telif fwd.is_empty():
\t\t\t\tfwd = p
\tvar hit: Dictionary = {}
\tif cur_id == "ch1_gac_tro":
\t\tif not bool(flags.get("talkedChiHanhCh1", false)):
\t\t\thit = _find_prop_enc(props, "enc_ch1_chi_hanh")
\t\telif not bool(flags.get("tookLeafletsCh1", false)):
\t\t\thit = _find_prop_enc(props, "enc_ch1_crate")
\telif cur_id == "ch1_pho_dem":
\t\tvar posted_raw: Variant = flags.get("postedWalls", [])
\t\tvar posted: Array = posted_raw if posted_raw is Array else []
\t\tfor sp in posters:
\t\t\tif sp is Dictionary and not posted.has(str(sp.get("id", ""))):
\t\t\t\treturn {"x": float(sp.get("x", 0)) + float(sp.get("w", 40)) * 0.5, "y": float(sp.get("y", 0)) + float(sp.get("h", 28)) * 0.5, "label": str(sp.get("label", "Dán truyền đơn"))}
\t\tif not bool(flags.get("passedCheckpointCh1", false)):
\t\t\thit = _find_prop_enc(props, "enc_ch1_checkpoint")
\telif cur_id == "ch1_ngo_cho" and not bool(flags.get("printerUnlockedCh1", false)):
\t\thit = _find_prop_enc(props, "enc_ch1_printer")
\telif cur_id == "ch2_rap_hat":
\t\tif not bool(flags.get("heardSpeakerCh2", false)):
\t\t\thit = _find_prop_enc(props, "enc_ch2_speaker")
\t\telif not bool(flags.get("briefedCh2", false)):
\t\t\thit = _find_prop_enc(props, "enc_ch2_chi_hanh")
\telif cur_id == "ch2_pho_noi_thanh":
\t\tvar want: String = "ch2_nha_hat_lon"
\t\tif not bool(flags.get("persuadedFactory", false)):
\t\t\twant = "ch2_xuong_may"
\t\telif not bool(flags.get("persuadedMarket", false)):
\t\t\twant = "ch2_cho_hom"
\t\telif not bool(flags.get("persuadedSchool", false)):
\t\t\twant = "ch2_truong_hoc"
\t\thit = _find_prop_target_door(props, want)
\telif cur_id == "ch2_xuong_may":
\t\thit = _find_prop_enc(props, "enc_ch2_factory") if not bool(flags.get("persuadedFactory", false)) else _find_prop_target_door(props, "ch2_pho_noi_thanh")
\telif cur_id == "ch2_cho_hom":
\t\thit = _find_prop_enc(props, "enc_ch2_market") if not bool(flags.get("persuadedMarket", false)) else _find_prop_target_door(props, "ch2_pho_noi_thanh")
\telif cur_id == "ch2_truong_hoc":
\t\thit = _find_prop_enc(props, "enc_ch2_school") if not bool(flags.get("persuadedSchool", false)) else _find_prop_target_door(props, "ch2_pho_noi_thanh")
\telif cur_id == "ch2_nha_hat_lon" and not bool(flags.get("heartbeatDoneCh2", false)):
\t\thit = _find_prop_enc(props, "enc_ch2_heartbeat")
\telif cur_id == "ch3_xuat_quan":
\t\tif not bool(flags.get("joinedColumnCh3", false)):
\t\t\thit = _find_prop_enc(props, "enc_ch3_join")
\t\telif not bool(flags.get("tookFlagCh3", false)):
\t\t\thit = _find_prop_enc(props, "enc_ch3_take_flag")
\telif cur_id == "ch3_bao_an_binh" and not bool(flags.get("passedBarracksCh3", false)):
\t\thit = _find_prop_enc(props, "enc_ch3_barracks")
\telif cur_id == "ch3_phu_kham_sai" and not bool(flags.get("raisedFlagPalaceCh3", false)):
\t\thit = _find_prop_enc(props, "enc_ch3_hoist_flag")
\telif cur_id == "ch3_ba_dinh":
\t\thit = _find_prop_enc(props, "enc_bd_finale")
\t\tif hit.is_empty():
\t\t\thit = _find_prop_kind(props, "ba_dinh_spot")
\tif not hit.is_empty():
\t\treturn _center_prop(hit)
\tif not fwd.is_empty():
\t\treturn _center_prop(fwd)
\treturn {}

func apply_flag_patch(patch: Dictionary) -> void:
\tvar prev_took_leaf: bool = bool(flags.get("tookLeafletsCh1", false))
\tvar prev_ckpt: bool = bool(flags.get("passedCheckpointCh1", false))
\tvar prev_brief2: bool = bool(flags.get("briefedCh2", false))
\tvar prev_all2: bool = has_flag("allCh2Persuaded")
\tvar prev_flag3: bool = bool(flags.get("tookFlagCh3", false))
\tvar prev_bar3: bool = bool(flags.get("passedBarracksCh3", false))

\tfor k in patch.keys():
\t\tvar key: String = str(k)
\t\tvar val: Variant = patch[k]
\t\tif val is Array and flags.has(key) and flags[key] is Array:
\t\t\tvar existing: Array = flags[key]
\t\t\tfor item in val:
\t\t\t\tif not existing.has(item):
\t\t\t\t\texisting.append(item)
\t\telse:
\t\t\tflags[key] = val

\tsync_inventory_with_flags()

\tif not prev_took_leaf and bool(flags.get("tookLeafletsCh1", false)):
\t\tSoundEngine.play_sfx("stamp_success")
\t\ttoast_requested.emit("✓ Đã lấy xấp truyền đơn! Lối xuống Phố cũ phía Nam đã mở.")
\telif not prev_ckpt and bool(flags.get("passedCheckpointCh1", false)):
\t\tSoundEngine.play_sfx("stamp_success")
\t\ttoast_requested.emit("✓ Đã qua chốt gác! Lối sang Ngõ chợ phía Đông đã thông.")
\telif not prev_brief2 and bool(flags.get("briefedCh2", false)):
\t\tSoundEngine.play_sfx("stamp_success")
\t\ttoast_requested.emit("✓ Đã nhận chỉ thị! Lối sang Phố nội thành 16/8 đã mở.")
\telif not prev_all2 and has_flag("allCh2Persuaded"):
\t\tSoundEngine.play_sfx("stamp_success")
\t\ttoast_requested.emit("✓ Đã vận động đủ 3 giới! Cửa tiến tới Quảng trường Nhà hát Lớn đã mở.")
\telif not prev_flag3 and bool(flags.get("tookFlagCh3", false)):
\t\tSoundEngine.play_sfx("stamp_success")
\t\ttoast_requested.emit("✓ Đã nhận cờ Tổ quốc! Cửa xuất quân tiến về Phố Tràng Tiền đã mở.")
\telif not prev_bar3 and bool(flags.get("passedBarracksCh3", false)):
\t\tSoundEngine.play_sfx("stamp_success")
\t\ttoast_requested.emit("✓ Đã vượt qua Trại Bảo an binh! Lối tới Phủ Khâm sai đã mở.")
\tstate_changed.emit()

func unlock_doc(doc_id: String) -> void:
\tif doc_id != "" and not unlocked_docs.has(doc_id):
\t\tunlocked_docs.append(doc_id)
\t\t_sync_global_archive()
\t\tstate_changed.emit()

func unlock_secret(secret_id: String) -> void:
\tif secret_id != "" and not found_secrets.has(secret_id):
\t\tfound_secrets.append(secret_id)
\t\t_sync_global_archive()
\t\tSoundEngine.play_sfx("item_pickup")
\t\tstate_changed.emit()

func grant_item(item_id: String) -> void:
\tif item_id != "" and not inventory_ids.has(item_id):
\t\tinventory_ids.append(item_id)
\t\tSoundEngine.play_sfx("item_pickup")
\t\tstate_changed.emit()

func consume_item(item_id: String) -> void:
\tinventory_ids.erase(item_id)
\tstate_changed.emit()

func mark_wall_posted(wall_id: String, spot_label: String = "", doc_id: String = "") -> void:
\tvar posted_raw: Variant = flags.get("postedWalls", [])
\tvar posted: Array = posted_raw if posted_raw is Array else []
\tif not posted.has(wall_id):
\t\tposted.append(wall_id)
\t\tflags["postedWalls"] = posted
\t\tleaflets_remaining = maxi(0, leaflets_remaining - 1)
\t\tif doc_id != "":
\t\t\tunlock_doc(doc_id)
\t\tif posted.size() >= 5:
\t\t\tSoundEngine.play_sfx("stamp_success")
\t\t\ttoast_requested.emit("✓ Hoàn thành dán 5/5 truyền đơn! Hãy tới Ngõ chợ phía Đông báo cáo Bác thợ in.")
\t\telse:
\t\t\tSoundEngine.play_sfx("paper")
\t\t\ttoast_requested.emit("Đã dán tại %s (%d/5 chỗ)." % [spot_label if spot_label != "" else "tường", posted.size()])
\t\tstate_changed.emit()

func set_current_room(id: String, spawn: Vector2) -> void:
\troom_id = id
\tvar r: Dictionary = get_room(id)
\tchapter = int(r.get("chapter", chapter))
\tvar guards_raw: Variant = r.get("guards", [])
\tvar has_guards: bool = (guards_raw is Array) and (not guards_raw.is_empty())
\tif free_roam_mode or (not bool(r.get("isNight", true))) or (not has_guards):
\t\tcaught_count = 0
\tlast_save_label = "%s (%s)" % [str(r.get("title", id)), str(r.get("dateLabel", ""))]
\tplayer_pos = spawn
\tif not visited_rooms.has(id):
\t\tvisited_rooms.append(id)
\tif id == "ch3_ba_dinh":
\t\tunlock_doc("doc_21")
\t\tunlock_doc("doc_22")
\t\tunlock_secret("sec_3_8")
\t_capture_checkpoint()
\tstate_changed.emit()

func complete_current_map_flags(id: String) -> void:
\tmatch id:
\t\t"ch1_gac_tro":
\t\t\tflags["talkedChiHanhCh1"] = true
\t\t\tflags["tookLeafletsCh1"] = true
\t\t\tgrant_item("item_leaflets")
\t\t\tleaflets_remaining = maxi(leaflets_remaining, 6)
\t\t\tunlock_doc("doc_03")
\t\t"ch1_pho_dem":
\t\t\tflags["passedWatcherCh1"] = true
\t\t\tflags["passedCheckpointCh1"] = true
\t\t\tflags["postedWalls"] = ["wall_banyan", "wall_clock", "wall_dept", "wall_board", "wall_temple"]
\t\t\tleaflets_remaining = 0
\t\t\tfor d in ["doc_04", "doc_05", "doc_06", "doc_07"]:
\t\t\t\tunlock_doc(d)
\t\t"ch1_ngo_cho":
\t\t\tflags["printerUnlockedCh1"] = true
\t\t\tunlock_doc("doc_08")
\t\t"ch2_rap_hat":
\t\t\tflags["heardSpeakerCh2"] = true
\t\t\tflags["briefedCh2"] = true
\t\t\tunlock_doc("doc_09")
\t\t\tunlock_doc("doc_10")
\t\t"ch2_xuong_may":
\t\t\tflags["persuadedFactory"] = true
\t\t\tunlock_doc("doc_12")
\t\t"ch2_cho_hom":
\t\t\tflags["persuadedMarket"] = true
\t\t\tunlock_doc("doc_13")
\t\t"ch2_truong_hoc":
\t\t\tflags["persuadedSchool"] = true
\t\t\tunlock_doc("doc_14")
\t\t"ch2_pho_noi_thanh":
\t\t\tflags["persuadedFactory"] = true
\t\t\tflags["persuadedMarket"] = true
\t\t\tflags["persuadedSchool"] = true
\t\t\tunlock_doc("doc_11")
\t\t"ch2_nha_hat_lon":
\t\t\tflags["heartbeatDoneCh2"] = true
\t\t\tunlock_doc("doc_15")
\t\t\tunlock_doc("doc_16")
\t\t"ch3_xuat_quan":
\t\t\tflags["joinedColumnCh3"] = true
\t\t\tflags["tookFlagCh3"] = true
\t\t\tgrant_item("item_flag")
\t\t\tunlock_doc("doc_17")
\t\t\tunlock_doc("doc_18")
\t\t"ch3_trang_tien":
\t\t\tflags["joinedColumnCh3"] = true
\t\t\tflags["tookFlagCh3"] = true
\t\t\tflags["checkedChildCh3"] = true
\t\t\tgrant_item("item_flag")
\t\t\tunlock_doc("doc_19")
\t\t"ch3_bao_an_binh":
\t\t\tflags["joinedColumnCh3"] = true
\t\t\tflags["tookFlagCh3"] = true
\t\t\tflags["passedBarracksCh3"] = true
\t\t\tgrant_item("item_flag")
\t\t\tunlock_doc("doc_20")
\t\t"ch3_phu_kham_sai":
\t\t\tflags["joinedColumnCh3"] = true
\t\t\tflags["tookFlagCh3"] = true
\t\t\tflags["passedBarracksCh3"] = true
\t\t\tflags["raisedFlagPalaceCh3"] = true
\t\t\tgrant_item("item_flag")
\t\t\tunlock_doc("doc_21")
\t\t"ch3_dem_19_8":
\t\t\tflags["nightTransitionSeenCh3"] = true
\t\t\tunlock_doc("doc_22")
\t\t\tunlock_secret("sec_3_8")

func skip_to_next_map() -> void:
\tvar prev_id: String = room_id
\tvar idx: int = ROOM_ORDER.find(prev_id)
\tcomplete_current_map_flags(prev_id)
\tif idx == -1 or idx >= ROOM_ORDER.size() - 1:
\t\tunlock_doc("doc_22")
\t\tunlock_doc("doc_23")
\t\tunlock_secret("sec_3_8")
\t\tcinematic_requested.emit("declaration_2_9")
\t\treturn
\tvar next_id: String = ROOM_ORDER[idx + 1]
\tvar next_room: Dictionary = get_room(next_id)
\tvar sp_raw: Variant = next_room.get("defaultSpawn", {"x": 160, "y": 160})
\tvar sp: Dictionary = sp_raw if sp_raw is Dictionary else {"x": 160, "y": 160}
\tvar spawn_vec := Vector2(float(sp.get("x", 160)), float(sp.get("y", 160)))
\tvar interlude: Dictionary = get_transition_interlude(prev_id, next_id)
\troom_change_requested.emit(next_id, spawn_vec)
\ttransition_requested.emit(prev_id, next_id, interlude)
\ttoast_requested.emit("Đã hoàn thành nhiệm vụ và chuyển sang %s." % str(next_room.get("title", next_id)))

func handle_guard_caught(guard_label: String) -> void:
\tvar cur_room: Dictionary = get_room(room_id)
\tif free_roam_mode or (not bool(cur_room.get("isNight", true))):
\t\tcaught_count = 0
\t\treturn
\tcaught_count += 1
\tstate_changed.emit()
\tif caught_count >= 3:
\t\ttotal_defeats += 1
\t\tglobal_defeats += 1
\t\t_save_global_archive()
\t\tgame_over_requested.emit({
\t\t\t"title": "Bị lính tuần bắt giữ đủ 3 lần",
\t\t\t"detail": "Ánh đèn pin của %s đã khóa chặt bóng dáng bạn. Sau ba lần lộ bóng liên tiếp, cơ sở phải tạm rút để bảo toàn lực lượng." % guard_label,
\t\t\t"historicalNote": "Hoạt động bí mật đêm tháng 7/1945 đòi hỏi sự kiên nhẫn tuyệt đối: đứng nín thở bất động trong bóng tối khi đèn pin quét qua.",
\t\t\t"hint": "Hãy nấp vào các vùng tối hoặc sau chum nước và giữ phím Space (Nín thở) khi lính tuần quét đèn qua."
\t\t})
\telse:
\t\ttoast_requested.emit("Suýt lộ trước %s! (%d/3). Giữ Ctrl để rón rén, nấp bóng tối và giữ Space nín thở!" % [guard_label, caught_count])
\t\tvar sp_raw: Variant = cur_room.get("defaultSpawn", {"x": 160, "y": 160})
\t\tvar sp: Dictionary = sp_raw if sp_raw is Dictionary else {"x": 160, "y": 160}
\t\troom_change_requested.emit(room_id, Vector2(float(sp.get("x", 160)), float(sp.get("y", 160))))

func get_save_slot_info(slot: int) -> Dictionary:
\tvar path: String = "user://save_slot_%d.json" % slot
\tif not FileAccess.file_exists(path):
\t\treturn {}
\tvar parsed: Variant = _load_json(path)
\tif parsed is Dictionary:
\t\treturn parsed
\treturn {}

func has_any_save() -> bool:
\tfor s in [1, 2, 3]:
\t\tif FileAccess.file_exists("user://save_slot_%d.json" % s):
\t\t\treturn true
\treturn false

func save_game(slot: int = 1, silent: bool = false) -> void:
\tvar cur: Dictionary = get_room(room_id)
\tlast_save_label = "%s (%s)" % [str(cur.get("title", room_id)), str(cur.get("dateLabel", ""))]
\tvar payload: Dictionary = _serialize_state()
\t_capture_checkpoint()
\tvar path: String = "user://save_slot_%d.json" % slot
\tvar f: FileAccess = FileAccess.open(path, FileAccess.WRITE)
\tif f != null:
\t\tf.store_string(JSON.stringify(payload, "\\t"))
\t\tf.close()
\t\tif not silent:
\t\t\tSoundEngine.play_sfx("save_chime")
\t\t\ttoast_requested.emit("Đã lưu hành trình vào Ô %d." % slot)

func auto_save_on_room_change() -> void:
\tsave_game(1, true)

func load_game(slot: int = 1) -> bool:
\tvar path: String = "user://save_slot_%d.json" % slot
\tif not FileAccess.file_exists(path):
\t\ttoast_requested.emit("Ô %d hiện chưa có dữ liệu lưu." % slot)
\t\treturn false
\tvar parsed: Variant = _load_json(path)
\tif not (parsed is Dictionary):
\t\treturn false
\t_apply_state_dict(parsed)
\t_capture_checkpoint()
\tstate_changed.emit()
\troom_change_requested.emit(room_id, player_pos)
\ttoast_requested.emit("Đã mở lại hành trình từ Ô %d." % slot)
\treturn true
`;
}

function buildPlayerGd(): string {
  return `extends CharacterBody2D

signal noise_alert(pos: Vector2)
signal stance_changed(stance: String, noise_level: float, holding_breath: bool, breath_stamina: float)

const SPEED_SPRINT: float = 275.0
const SPEED_WALK: float = 168.0
const SPEED_SNEAK: float = 92.0
const NOISE_ALERT_THRESHOLD: float = 68.0
const SPRINT_MAX_SECONDS: float = 3.0
const SPRINT_EXHAUSTED_RECOVERY_SECONDS: float = 5.0
const SPRINT_PARTIAL_RECOVERY_SECONDS: float = 3.0

var noise_level: float = 0.0
var move_stance: String = "walk"
var holding_breath: bool = false
var silent_hide: bool = false
var _q_was_down: bool = false
var breath_stamina: float = 1.0
var sprint_stamina: float = 1.0
var sprint_exhausted: bool = false
var in_shadow: bool = false
var is_hidden: bool = false
var input_enabled: bool = true
var walk_phase: float = 0.0
var alert_cooldown: float = 0.0
var ripple_timer: float = 0.0
var hazard_kind: String = ""
var is_night_room: bool = true
var has_guards: bool = false
var _prev_breath_sfx: bool = false
var _prev_shadow_sfx: bool = false

var facing_dir: Vector2 = Vector2(0.0, 1.0)
var idle_time: float = 0.0
var scarf_trail: Array[Vector2] = []
var dust_puffs: Array = []
var _step_accum: float = 0.0
var cam: Camera2D = null
var touch_move_vec: Vector2 = Vector2.ZERO
var touch_breath_held: bool = false

func _ready() -> void:
\tcollision_layer = 2
\tcollision_mask = 1
\tvar col := CollisionShape2D.new()
\tvar rect := RectangleShape2D.new()
\trect.size = Vector2(20, 18)
\tcol.shape = rect
\tadd_child(col)
\tfor i in range(4):
\t\tscarf_trail.append(global_position)

\t# Lock camera dead-center on player at tight intimate Web zoom (1.95x desktop / 1.60x narrow)
\tcam = Camera2D.new()
\tcam.name = "Camera2D"
\tcam.position_smoothing_enabled = false
\tvar vp_w: float = get_viewport().get_visible_rect().size.x if get_viewport() != null else 1280.0
\tvar z: float = 1.6 if vp_w < 768.0 else 1.95
\tcam.zoom = Vector2(z, z)
\tcam.enabled = true
\tadd_child(cam)

func set_camera_active(enabled: bool) -> void:
\tif cam != null:
\t\tcam.enabled = enabled
\t\tif enabled:
\t\t\tcam.make_current()

func set_camera_limits(_room_w: float, _room_h: float) -> void:
\t# Deliberately unclamped to match Web CanvasStage dead-center framing (#0B0A09 clear outside map)
\tpass

func refresh_sprite() -> void:
\tqueue_redraw()

func _physics_process(delta: float) -> void:
\tif alert_cooldown > 0.0:
\t\talert_cooldown -= delta
\tif ripple_timer > 0.0:
\t\tripple_timer -= delta

\tif not input_enabled:
\t\tvelocity = Vector2.ZERO
\t\tholding_breath = false
\t\tbreath_stamina = minf(1.0, breath_stamina + delta * 0.45)
\t\tnoise_level = maxf(0.0, noise_level - 48.0 * delta)
\t\tstance_changed.emit("walk", noise_level, false, breath_stamina)
\t\tqueue_redraw()
\t\treturn

\tvar dir := Vector2.ZERO
\tif Input.is_physical_key_pressed(KEY_W) or Input.is_physical_key_pressed(KEY_UP):
\t\tdir.y -= 1.0
\tif Input.is_physical_key_pressed(KEY_S) or Input.is_physical_key_pressed(KEY_DOWN):
\t\tdir.y += 1.0
\tif Input.is_physical_key_pressed(KEY_A) or Input.is_physical_key_pressed(KEY_LEFT):
\t\tdir.x -= 1.0
\tif Input.is_physical_key_pressed(KEY_D) or Input.is_physical_key_pressed(KEY_RIGHT):
\t\tdir.x += 1.0
\tif dir == Vector2.ZERO and touch_move_vec.length_squared() > 0.01:
\t\tdir = touch_move_vec

\tvar is_moving: bool = dir.length_squared() > 0.0
\tif is_moving and dir.length_squared() > 1.0:
\t\tdir = dir.normalized()

\tvar shift_held: bool = Input.is_physical_key_pressed(KEY_SHIFT) or Input.is_key_pressed(KEY_SHIFT)
\tvar ctrl_held: bool = Input.is_physical_key_pressed(KEY_CTRL) or Input.is_key_pressed(KEY_CTRL)
\tvar space_held: bool = Input.is_physical_key_pressed(KEY_SPACE) or Input.is_key_pressed(KEY_SPACE) or touch_breath_held
\tvar q_down: bool = Input.is_physical_key_pressed(KEY_Q) or Input.is_key_pressed(KEY_Q)
\tif q_down and not _q_was_down:
\t\tsilent_hide = not silent_hide
\t\tSoundEngine.play_sfx("silent_on" if silent_hide else "silent_off")
\t_q_was_down = q_down
\tif is_moving and silent_hide:
\t\tsilent_hide = false
\t\tSoundEngine.play_sfx("silent_off")

\tholding_breath = (space_held and (not is_moving) and (breath_stamina > 0.02)) or silent_hide
\tif silent_hide:
\t\tbreath_stamina = minf(1.0, breath_stamina + delta * 0.20)
\telif holding_breath:
\t\tbreath_stamina = maxf(0.0, breath_stamina - delta * 0.24)
\telse:
\t\tbreath_stamina = minf(1.0, breath_stamina + delta * 0.36)

\tif breath_stamina <= 0.0:
\t\tis_hidden = silent_hide
\telse:
\t\tis_hidden = silent_hide or (in_shadow and holding_breath and (not is_moving) and (breath_stamina > 0.02))

\tvar stealth_room: bool = is_night_room and has_guards
\tvar pure_breath: bool = stealth_room and holding_breath and (not silent_hide)
\tif pure_breath != _prev_breath_sfx:
\t\t_prev_breath_sfx = pure_breath
\t\tSoundEngine.play_sfx("breath_in" if pure_breath else "breath_out")
\tvar shadow_now: bool = stealth_room and in_shadow
\tif shadow_now != _prev_shadow_sfx:
\t\t_prev_shadow_sfx = shadow_now
\t\tSoundEngine.play_sfx("shadow_in" if shadow_now else "shadow_out")

\tvar wants_sprint: bool = (not ctrl_held) and shift_held and is_moving
\tvar can_sprint: bool = (not sprint_exhausted) and sprint_stamina > 0.0
\tvar speed: float = SPEED_WALK
\tif ctrl_held:
\t\tmove_stance = "sneak"
\t\tspeed = SPEED_SNEAK
\telif wants_sprint and can_sprint:
\t\tmove_stance = "sprint"
\t\tspeed = SPEED_SPRINT
\telse:
\t\tmove_stance = "walk"
\t\tspeed = SPEED_WALK

\tvar prev_pos: Vector2 = global_position
\tvelocity = dir * speed
\tmove_and_slide()
\tvar actually_moved: bool = global_position.distance_to(prev_pos) > 0.2
\tif sprint_exhausted:
\t\tsprint_stamina = minf(1.0, sprint_stamina + delta / SPRINT_EXHAUSTED_RECOVERY_SECONDS)
\t\tif sprint_stamina >= 1.0:
\t\t\tsprint_exhausted = false
\telif wants_sprint and actually_moved:
\t\tsprint_stamina = maxf(0.0, sprint_stamina - delta / SPRINT_MAX_SECONDS)
\t\tif sprint_stamina <= 0.0:
\t\t\tsprint_exhausted = true
\telse:
\t\tsprint_stamina = minf(1.0, sprint_stamina + delta / SPRINT_PARTIAL_RECOVERY_SECONDS)
\trotation = lerpf(rotation, (facing_dir.x * 0.14) if (move_stance == "sprint" and actually_moved) else 0.0, minf(1.0, delta * 10.0))
\tGameState.player_pos = global_position
\tidle_time += delta

\tif actually_moved:
\t\tfacing_dir = dir
\t\twalk_phase += delta * (16.0 if move_stance == "sprint" else (6.0 if move_stance == "sneak" else 10.0))
\t\t_step_accum += global_position.distance_to(prev_pos)
\t\tvar step_th: float = 28.0 if move_stance == "sprint" else 42.0
\t\tif _step_accum > step_th:
\t\t\t_step_accum = 0.0
\t\t\tvar is_wood: bool = GameState.room_id in ["ch1_gac_tro", "ch2_rap_hat"]
\t\t\tvar step_sfx: String = "step_walk"
\t\t\tvar step_vol: float = 0.68
\t\t\tif hazard_kind == "puddle":
\t\t\t\tstep_sfx = "step_puddle"
\t\t\t\tstep_vol = 0.90 if move_stance == "sprint" else (0.55 if move_stance == "sneak" else 0.78)
\t\t\telif hazard_kind == "gravel":
\t\t\t\tstep_sfx = "step_gravel"
\t\t\t\tstep_vol = 0.85 if move_stance == "sprint" else (0.55 if move_stance == "sneak" else 0.72)
\t\t\telif hazard_kind == "plank" or (is_wood and move_stance != "sneak"):
\t\t\t\tstep_sfx = "step_plank"
\t\t\t\tstep_vol = 0.88 if move_stance == "sprint" else (0.55 if move_stance == "sneak" else 0.65)
\t\t\telif move_stance == "sneak":
\t\t\t\tstep_sfx = "step_sneak"
\t\t\t\tstep_vol = 0.55
\t\t\telif move_stance == "sprint":
\t\t\t\tstep_sfx = "step_sprint"
\t\t\t\tstep_vol = 0.85
\t\t\tSoundEngine.play_sfx_vol(step_sfx, step_vol, randf_range(0.93, 1.07))
\t\t\tif dust_puffs.size() < 16:
\t\t\t\tdust_puffs.append({"pos": global_position + Vector2(randf_range(-3.0, 3.0), 13.0), "age": 0.0, "max": 0.42 if move_stance == "sprint" else 0.34, "r": 5.5 if move_stance == "sprint" else 3.5})

\t# Update dynamic scarf / ribbon trail with subtle wind sway
\tif scarf_trail.size() < 4:
\t\tscarf_trail.clear()
\t\tfor i in range(4):
\t\t\tscarf_trail.append(global_position)
\tvar wind_x: float = sin(idle_time * 2.2) * 3.8 + (-2.4 if is_night_room else -1.5)
\tvar wind_y: float = cos(idle_time * 1.7) * 1.8
\tscarf_trail[0] = global_position + Vector2(-facing_dir.x * 2.0, -5.0)
\tfor i in range(1, scarf_trail.size()):
\t\tvar p_node: Vector2 = scarf_trail[i - 1]
\t\tvar target_p := p_node + Vector2(wind_x * 0.65 - facing_dir.x * 3.4, wind_y * 0.4 + 2.6)
\t\tvar follow: float = minf(1.0, delta * float(15 - i * 2))
\t\tscarf_trail[i] = scarf_trail[i].lerp(target_p, follow)

\tvar i_p: int = dust_puffs.size() - 1
\twhile i_p >= 0:
\t\tvar pf: Dictionary = dust_puffs[i_p]
\t\tpf["age"] = float(pf.get("age", 0.0)) + delta
\t\tif float(pf["age"]) >= float(pf.get("max", 0.35)):
\t\t\tdust_puffs.remove_at(i_p)
\t\ti_p -= 1

\t# Exact parity with stealth.ts stepNoiseLevel()
\tif not is_moving:
\t\tnoise_level = clampf(noise_level - 48.0 * delta, 0.0, 100.0)
\telse:
\t\tvar target: float = 36.0
\t\tvar rate: float = 22.0
\t\tif move_stance == "sneak":
\t\t\ttarget = 6.0
\t\t\trate = 38.0
\t\telif move_stance == "sprint":
\t\t\ttarget = 96.0
\t\t\trate = 52.0
\t\tif noise_level < target:
\t\t\tnoise_level = minf(target, noise_level + rate * delta)
\t\telse:
\t\t\tnoise_level = maxf(target, noise_level - 32.0 * delta)
\t\tif move_stance != "sneak" and hazard_kind == "puddle":
\t\t\tnoise_level = minf(100.0, noise_level + 32.0 * minf(1.0, delta * 8.0))
\t\telif move_stance != "sneak" and hazard_kind == "gravel":
\t\t\tnoise_level = minf(100.0, noise_level + 26.0 * minf(1.0, delta * 8.0))
\t\tnoise_level = clampf(noise_level, 0.0, 100.0)

\tif noise_level >= NOISE_ALERT_THRESHOLD and alert_cooldown <= 0.0:
\t\talert_cooldown = 1.6
\t\tripple_timer = 0.75
\t\tnoise_alert.emit(global_position)

\tstance_changed.emit(move_stance, noise_level, holding_breath, breath_stamina)
\tqueue_redraw()

func _draw() -> void:
\tvar is_moving: bool = velocity.length_squared() > 4.0
\tvar is_sneak: bool = (move_stance == "sneak")
\tvar is_sprint: bool = (move_stance == "sprint" and is_moving)
\tvar stride: float = sin(walk_phase) if is_moving else 0.0
\tvar bob: float = -absf(sin(walk_phase)) * 2.6 if is_moving else sin(idle_time * 2.6) * 0.9
\tvar squat: float = 2.4 if is_sneak else 0.0
\tvar lean: float = facing_dir.x * 2.2 if is_sprint else 0.0
\tvar player_blink: bool = fmod(idle_time, 3.4) > 3.26

\t# Expanding crimson noise ripple when stepping loudly
\tif ripple_timer > 0.0:
\t\tvar prog: float = 1.0 - (ripple_timer / 0.75)
\t\tdraw_arc(Vector2.ZERO, 16.0 + prog * 220.0, 0.0, TAU, 48, Color(0.839, 0.204, 0.165, maxf(0.0, 0.85 * (1.0 - prog))), 2.0)

\t# Footstep dust puffs in local space
\tfor pf_raw in dust_puffs:
\t\tvar pf: Dictionary = pf_raw
\t\tvar pt: float = float(pf.get("age", 0.0)) / maxf(0.05, float(pf.get("max", 0.35)))
\t\tvar lp: Vector2 = pf.get("pos", global_position) - global_position
\t\tvar pr: float = float(pf.get("r", 3.5)) * (0.6 + pt * 1.1)
\t\tdraw_circle(lp + Vector2(0.0, -pt * 4.0), pr, Color(0.85, 0.80, 0.72, 0.34 * (1.0 - pt)))

\t# Soft ground contact shadow
\tdraw_set_transform(Vector2(0, 14), 0.0, Vector2(1.0, 0.42))
\tdraw_circle(Vector2.ZERO, 13.0 if is_sprint else 11.5, Color(0.0, 0.0, 0.0, 0.55))
\tdraw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

\t# Dynamic flowing scarf / ribbon / áo dài trail
\tvar is_ba_dinh_nu: bool = (GameState.gender == "nu" and GameState.room_id == "ch3_ba_dinh")
\tif scarf_trail.size() >= 2:
\t\tvar pts := PackedVector2Array()
\t\tfor i in range(scarf_trail.size()):
\t\t\tvar off_y: float = (bob + squat) if i == 0 else bob * 0.4
\t\t\tpts.append((scarf_trail[i] - global_position) + Vector2(0.0, off_y))
\t\tdraw_polyline(pts, Color(0.918, 0.886, 0.816, 1.0) if is_ba_dinh_nu else Color(0.839, 0.204, 0.165, 1.0), 5.5 if is_ba_dinh_nu else 3.4, true)

\t# Animated alternating legs
\tvar leg_swing: float = stride * (5.5 if is_sprint else 3.2)
\tvar leg_c := Color(0.094, 0.086, 0.078, 1.0)
\tdraw_rect(Rect2(-6.0 + lean * 0.5, 8.0 + squat + maxf(0.0, leg_swing * 0.4), 4.5, 6.0 - squat * 0.4), leg_c, true)
\tdraw_rect(Rect2(1.5 + lean * 0.5, 8.0 + squat + maxf(0.0, -leg_swing * 0.4), 4.5, 6.0 - squat * 0.4), leg_c, true)

\t# Crisp Web-matched Minh silhouette with ink outline / crimson night rim
\tvar coat := Color(0.918, 0.886, 0.816, 1.0) if is_ba_dinh_nu else Color(0.173, 0.165, 0.153, 1.0)
\tvar torso_r := Rect2(-8.0 + lean, -6.0 + bob + squat, 16.0, 16.0 - squat * 0.4)
\tdraw_rect(torso_r, coat, true)
\tdraw_rect(torso_r, Color(0.839, 0.204, 0.165, 0.55) if is_night_room else Color(0.043, 0.039, 0.035, 1.0), false, 1.3)

\t# Swinging arms + Chapter 3 red armband
\tvar arm_c := Color(0.875, 0.839, 0.761, 1.0) if is_ba_dinh_nu else Color(0.125, 0.118, 0.106, 1.0)
\tdraw_rect(Rect2(-10.5 + lean, -4.0 + bob + squat - stride * 2.2, 3.2, 9.0), arm_c, true)
\tdraw_rect(Rect2(7.5 + lean, -4.0 + bob + squat + stride * 2.2, 3.2, 9.0), arm_c, true)
\tif GameState.chapter == 3:
\t\tdraw_rect(Rect2(6.5 + lean, -1.0 + bob + squat + stride * 2.2, 4.5, 4.5), Color(0.722, 0.145, 0.118, 1.0), true)
\tif bool(GameState.flags.get("tookFlagCh3", false)) or GameState.inventory_ids.has("item_flag"):
\t\tvar fw: float = sin(idle_time * 7.2) * 2.0
\t\tdraw_line(Vector2(10.0 + lean, 4.0 + bob + squat), Vector2(10.0 + lean, -24.0 + bob + squat), Color(0.620, 0.482, 0.310, 1.0), 1.8)
\t\tdraw_rect(Rect2(10.0 + lean, -24.0 + bob + squat + fw * 0.25, 13.0, 8.5), Color(0.839, 0.204, 0.165, 1.0), true)
\t\tdraw_circle(Vector2(16.5 + lean, -19.5 + bob + squat + fw * 0.25), 1.8, Color(0.910, 0.773, 0.278, 1.0))

\t# Vertical sprint stamina bar beside player
\tif sprint_stamina < 0.995 or sprint_exhausted or is_sprint:
\t\tvar bw: float = 5.0
\t\tvar bh: float = 28.0
\t\tvar bx: float = 18.0
\t\tvar by: float = -16.0
\t\tvar fh: float = clampf(bh * sprint_stamina, 0.0, bh)
\t\tdraw_rect(Rect2(bx - 1.0, by - 1.0, bw + 2.0, bh + 2.0), Color(0.043, 0.039, 0.035, 0.88), true)
\t\tvar sc := Color(0.839, 0.204, 0.165, 1.0) if sprint_exhausted else (Color(0.831, 0.608, 0.259, 1.0) if sprint_stamina < 0.3 else Color(0.918, 0.886, 0.816, 1.0))
\t\tdraw_rect(Rect2(bx, by + (bh - fh), bw, fh), sc, true)
\t\tdraw_rect(Rect2(bx - 1.0, by - 1.0, bw + 2.0, bh + 2.0), sc, false, 0.9)

\t# Head, swaying bangs, and directional blinking eyes
\tvar hc := Vector2(lean * 1.15, -12.5 + bob + squat)
\tdraw_circle(hc, 8.6, Color(0.918, 0.886, 0.816, 1.0))
\tdraw_arc(hc, 8.6, 0.0, TAU, 24, Color(0.043, 0.039, 0.035, 1.0), 1.5)
\tvar hair_sway: float = sin(idle_time * 3.1) * 1.2 - facing_dir.x * 1.5
\tvar hair_pts := PackedVector2Array()
\tfor k in range(11):
\t\tvar ang: float = lerpf(PI * 0.95, PI * 2.05, float(k) / 10.0)
\t\thair_pts.append(hc + Vector2(hair_sway * 0.3 + cos(ang) * 8.2, -2.2 + sin(ang) * 8.2))
\tdraw_colored_polygon(hair_pts, Color(0.094, 0.086, 0.102, 1.0))

\tif facing_dir.y > -0.65:
\t\tvar ex: float = facing_dir.x * 2.4
\t\tvar ey: float = facing_dir.y * 1.2
\t\tif player_blink:
\t\t\tdraw_line(hc + Vector2(ex - 4.0, ey + 0.5), hc + Vector2(ex - 1.5, ey + 0.5), Color(0.094, 0.086, 0.078, 1.0), 1.2)
\t\t\tdraw_line(hc + Vector2(ex + 1.5, ey + 0.5), hc + Vector2(ex + 4.0, ey + 0.5), Color(0.094, 0.086, 0.078, 1.0), 1.2)
\t\telse:
\t\t\tvar eye_c := Color(0.094, 0.086, 0.078, 1.0)
\t\t\tdraw_rect(Rect2(hc.x + ex - 3.6, hc.y + ey - 0.6, 2.1, 2.6), eye_c, true)
\t\t\tdraw_rect(Rect2(hc.x + ex + 1.5, hc.y + ey - 0.6, 2.1, 2.6), eye_c, true)

\t# Silent stillness [Q] green ring + label (flashlights ignore player)
\tif silent_hide:
\t\tvar s_r: float = 18.0 + sin(idle_time * 3.0) * 2.0
\t\tdraw_arc(Vector2.ZERO, s_r, 0.0, TAU, 32, Color(0.373, 0.612, 0.349, 0.85), 2.0)
\t\tdraw_string(ThemeDB.fallback_font, Vector2(-42.0, -28.0), "Im lặng [Q]", HORIZONTAL_ALIGNMENT_CENTER, 84.0, 9, Color(0.565, 0.824, 0.541, 1.0))
\t# Contracting crimson breath-hold ring when holding Space at night
\telif holding_breath and is_night_room:
\t\tvar ring_r: float = 14.0 + breath_stamina * 14.0
\t\tdraw_arc(Vector2.ZERO, ring_r, 0.0, TAU, 32, Color(0.839, 0.204, 0.165, 1.0), 2.5)
`;
}

function buildGuardGd(): string {
  return `extends Node2D

signal player_caught(guard_label: String)

const DETECTION_GRACE_SECONDS: float = 0.5

var guard_id: String = ""
var guard_label: String = "Lính tuần"
var guard_kind: String = "nhat"
var waypoints: Array[Vector2] = []
var patrol_speed: float = 62.0
var fov_angle: float = 0.8
var fov_range: float = 185.0
var pause_at_wp: float = 0.85

var wp_index: int = 0
var pause_timer: float = 0.0
var facing: float = 0.0
var alert_target: Vector2 = Vector2.ZERO
var alert_timer: float = 0.0
var ai_state: String = "patrol"
var smoke_cooldown: float = 11.0
var lost_sight_timer: float = 0.0
var warning_level: float = 0.0
var detection_timer: float = 0.0
var detection_ratio: float = 0.0
var undetected_time: float = 0.0
var has_shown_detection_tutorial: bool = false
var corridor_angle: float = 0.0
var corridor_timer: float = 0.0
var step_pulse: float = 0.0
var _step_accum: float = 0.0
var walls: Array[Rect2] = []
var player_ref: Node2D = null
var active: bool = true
var detect_cooldown: float = 0.0
var is_night_room: bool = true
var room_w: float = 1280.0
var room_h: float = 720.0
var safe_zone_center: Vector2 = Vector2(-9999.0, -9999.0)
var safe_zone_radius: float = 0.0
var _smoke_time: float = 0.0
var _rng := RandomNumberGenerator.new()

func setup(data: Dictionary, wall_rects: Array[Rect2], player_node: Node2D, p_is_night: bool = true, p_rw: float = 1280.0, p_rh: float = 720.0) -> void:
\t_rng.randomize()
\tguard_id = str(data.get("id", ""))
\tguard_label = str(data.get("label", "Lính tuần"))
\tguard_kind = str(data.get("kind", "nhat"))
\tpatrol_speed = float(data.get("speed", 62.0))
\tfov_angle = minf(float(data.get("fovAngle", 0.8)), 0.85)
\tfov_range = float(data.get("fovRange", 185.0))
\tpause_at_wp = float(data.get("pauseAtWaypoint", 0.85))
\twalls = wall_rects
\tplayer_ref = player_node
\tis_night_room = p_is_night
\troom_w = p_rw
\troom_h = p_rh
\twaypoints.clear()
\tvar raw_wps_v: Variant = data.get("waypoints", [])
\tvar raw_wps: Array = raw_wps_v if raw_wps_v is Array else []
\tfor wp in raw_wps:
\t\tif wp is Dictionary:
\t\t\twaypoints.append(Vector2(float(wp.get("x", 0)), float(wp.get("y", 0))))
\tif waypoints.size() > 0:
\t\tposition = waypoints[0]
\tif waypoints.size() > 1:
\t\tfacing = (waypoints[1] - waypoints[0]).angle()
\tcorridor_angle = facing
\tcorridor_timer = 1.6

func alert_to(pos: Vector2) -> void:
\talert_target = pos
\talert_timer = 4.2
\tai_state = "investigate"
\tsmoke_cooldown = 12.0
\twarning_level = 0.85

func _has_los(from_pt: Vector2, to_pt: Vector2) -> bool:
\tvar steps: int = 12
\tfor i in range(1, steps):
\t\tvar t: float = float(i) / float(steps)
\t\tvar p: Vector2 = from_pt.lerp(to_pt, t)
\t\tfor r in walls:
\t\t\tif r.has_point(p):
\t\t\t\treturn false
\treturn true

func _ray_end(angle: float) -> Vector2:
\tvar step_len: float = 8.0
\tvar d: float = step_len
\tvar dir: Vector2 = Vector2.from_angle(angle)
\twhile d < fov_range:
\t\tvar pt: Vector2 = position + dir * d
\t\tfor r in walls:
\t\t\tif r.has_point(pt):
\t\t\t\treturn pt
\t\td += step_len
\treturn position + dir * fov_range

func _measure_clearance(angle: float, max_d: float = 220.0) -> float:
\tvar dir: Vector2 = Vector2.from_angle(angle)
\tvar d: float = 16.0
\twhile d <= max_d:
\t\tvar pt: Vector2 = position + dir * d
\t\tif pt.x < 42.0 or pt.y < 42.0 or pt.x > room_w - 42.0 or pt.y > room_h - 42.0:
\t\t\treturn d - 16.0
\t\tfor r in walls:
\t\t\tif r.grow(14.0).has_point(pt):
\t\t\t\treturn d - 16.0
\t\td += 14.0
\treturn max_d

func _choose_corridor_angle() -> float:
\tvar dirs: Array[float] = [0.0, PI * 0.5, PI, -PI * 0.5, PI * 0.25, -PI * 0.25, PI * 0.75, -PI * 0.75]
\tvar best_ang: float = corridor_angle + PI
\tvar best_score: float = -1.0
\tfor ang in dirs:
\t\tvar clr: float = _measure_clearance(ang, 220.0)
\t\tif clr < 48.0:
\t\t\tcontinue
\t\tvar diff_back: float = absf(wrapf(ang - (corridor_angle + PI), -PI, PI))
\t\tvar forward_bonus: float = 40.0 if diff_back > 0.7 else 0.0
\t\tvar score: float = clr + forward_bonus + _rng.randf_range(0.0, 75.0)
\t\tif score > best_score:
\t\t\tbest_score = score
\t\t\tbest_ang = ang
\treturn best_ang

func _try_step(next_p: Vector2) -> bool:
\tif next_p.x < 36.0 or next_p.y < 36.0 or next_p.x > room_w - 36.0 or next_p.y > room_h - 36.0:
\t\treturn false
\tfor r in walls:
\t\tif r.grow(12.0).has_point(next_p):
\t\t\treturn false
\tposition = next_p
\treturn true

func _process(delta: float) -> void:
\tif detect_cooldown > 0.0:
\t\tdetect_cooldown -= delta
\tstep_pulse = maxf(0.0, step_pulse - delta * 3.0)

\tif active and waypoints.size() > 0:
\t\t_smoke_time += delta
\t\tvar sabotage_mul: float = 0.8 if GameState.has_flag("sideQuest_SabotageInProgress") else 1.0
\t\tvar food_done: bool = GameState.has_flag("sideQuest_FoodDonated")
\t\tvar eff_speed: float = patrol_speed * sabotage_mul
\t\tvar prev_pos: Vector2 = position
\t\tsmoke_cooldown = maxf(0.0, smoke_cooldown - delta)
\t\tif ai_state == "lost_sight":
\t\t\tlost_sight_timer -= delta
\t\t\tfacing += sin(lost_sight_timer * 4.2) * delta * 1.1
\t\t\tif lost_sight_timer <= 0.0:
\t\t\t\tai_state = "patrol"
\t\telif ai_state == "smoke_break":
\t\t\tpause_timer -= delta
\t\t\tfacing += sin(pause_timer * 1.6) * delta * 0.25
\t\t\tif pause_timer <= 0.0:
\t\t\t\tai_state = "patrol"
\t\t\t\tsmoke_cooldown = _rng.randf_range(12.0, 18.0)
\t\telif alert_timer > 0.0:
\t\t\talert_timer -= delta
\t\t\tai_state = "investigate"
\t\t\tvar to_a: Vector2 = alert_target - position
\t\t\tif to_a.length() > 18.0:
\t\t\t\tfacing = to_a.angle()
\t\t\t\t_try_step(position + to_a.normalized() * (eff_speed * 1.12 * delta))
\t\t\telse:
\t\t\t\talert_timer = 0.0
\t\t\t\tai_state = "lost_sight"
\t\t\t\tlost_sight_timer = 1.8
\t\telif pause_timer > 0.0:
\t\t\tpause_timer -= delta
\t\t\tfacing += sin(pause_timer * 2.5) * delta * 0.85
\t\telif smoke_cooldown <= 0.0 and walls.size() > 0:
\t\t\tai_state = "smoke_break"
\t\t\tpause_timer = 1.8 if food_done else 2.6
\t\t\tsmoke_cooldown = 16.0 if food_done else 14.0
\t\telif walls.size() > 0:
\t\t\tai_state = "suspicious" if warning_level > 0.3 else "patrol"
\t\t\tcorridor_timer -= delta
\t\t\tvar next_p: Vector2 = position + Vector2.from_angle(corridor_angle) * (eff_speed * delta)
\t\t\tif corridor_timer <= 0.0 or not _try_step(next_p):
\t\t\t\tcorridor_angle = _choose_corridor_angle()
\t\t\t\tcorridor_timer = _rng.randf_range(1.6, 3.8)
\t\t\t\tpause_timer = _rng.randf_range(0.32, 0.75) if food_done else _rng.randf_range(0.45, 1.15)
\t\t\tfacing = lerp_angle(facing, corridor_angle, minf(1.0, delta * 5.0))
\t\telse:
\t\t\tvar target: Vector2 = waypoints[wp_index]
\t\t\tvar diff: Vector2 = target - position
\t\t\tif diff.length() <= maxf(4.0, eff_speed * delta):
\t\t\t\tposition = target
\t\t\t\twp_index = (wp_index + 1) % waypoints.size()
\t\t\t\tpause_timer = pause_at_wp * (0.65 if food_done else 1.0)
\t\t\telse:
\t\t\t\tfacing = diff.angle()
\t\t\t\tposition += diff.normalized() * (eff_speed * delta)
\t\t_step_accum += position.distance_to(prev_pos)
\t\tif _step_accum >= 34.0:
\t\t\t_step_accum = 0.0
\t\t\tstep_pulse = 1.0

\twarning_level = maxf(0.0, warning_level - delta * 0.7)
\tvar in_beam: bool = false
\tvar det_scale: float = 1.0
\tif active and (not GameState.free_roam_mode) and player_ref != null and detect_cooldown <= 0.0:
\t\tvar to_p: Vector2 = player_ref.global_position - position
\t\tvar dist: float = to_p.length()
\t\tvar p_vel_v: Variant = player_ref.get("velocity")
\t\tvar p_vel: Vector2 = p_vel_v if p_vel_v is Vector2 else Vector2.ZERO
\t\tvar p_moving: bool = p_vel.length_squared() > 9.0
\t\tvar p_stance: String = str(player_ref.get("move_stance"))
\t\tvar p_noise_v: Variant = player_ref.get("noise_level")
\t\tvar p_noise: float = float(p_noise_v) if (p_noise_v is float or p_noise_v is int) else 0.0
\t\tvar p_shadow: bool = bool(player_ref.get("in_shadow"))
\t\tvar p_hold: bool = bool(player_ref.get("holding_breath"))
\t\tvar in_safe_zone: bool = (safe_zone_radius > 0.0 and player_ref.global_position.distance_to(safe_zone_center) <= safe_zone_radius)
\t\tvar p_silent: bool = bool(player_ref.get("silent_hide")) or in_safe_zone
\t\tvar p_stamina_v: Variant = player_ref.get("breath_stamina")
\t\tvar p_stamina: float = float(p_stamina_v) if (p_stamina_v is float or p_stamina_v is int) else 0.0
\t\tvar p_hidden: bool = p_silent or (p_shadow and p_hold and (not p_moving) and (p_stamina > 0.02))
\t\tif p_stamina <= 0.0:
\t\t\tp_hidden = p_silent
\t\tdet_scale = 0.72 if p_stance == "sneak" else (0.85 if p_stance == "walk" else 1.15)

\t\tif dist <= fov_range and not p_silent:
\t\t\tvar ang_diff: float = absf(wrapf(to_p.angle() - facing, -PI, PI))
\t\t\tif ang_diff <= fov_angle * 0.5 and _has_los(position, player_ref.global_position):
\t\t\t\tif not p_hidden:
\t\t\t\t\tin_beam = true
\t\t\t\t\twarning_level = maxf(warning_level, 0.85)
\t\t\t\telse:
\t\t\t\t\twarning_level = maxf(warning_level, 0.65)
\t\t\tif p_stance == "walk" or p_stance == "sneak":
\t\t\t\twarning_level = maxf(0.0, warning_level - delta * 0.3)
\t\tif not in_beam and (not p_silent) and p_moving and p_stance == "sprint" and dist <= 220.0:
\t\t\talert_to(player_ref.global_position)
\t\telif not in_beam and (not p_silent) and p_moving and p_noise >= 68.0 and dist <= 135.0:
\t\t\talert_to(player_ref.global_position)
\t\telif not in_beam and (not p_silent) and p_moving and p_stance != "sneak" and dist <= 56.0:
\t\t\tin_beam = true

\tif in_beam:
\t\tvar quiet_relief: float = maxf(0.82, 1.0 - floor(undetected_time / 30.0) * 0.03)
\t\tundetected_time = 0.0
\t\tdetection_timer = minf(DETECTION_GRACE_SECONDS, detection_timer + delta * det_scale * quiet_relief)
\t\tif detection_timer > 0.0 and not has_shown_detection_tutorial:
\t\t\thas_shown_detection_tutorial = true
\t\t\tGameState.toast_requested.emit("⚠️ Lính tuần phát hiện! Giữ Ctrl để rón rén hoặc Space nín thở!")
\telse:
\t\tundetected_time += delta
\t\tdetection_timer = maxf(0.0, detection_timer - delta * 1.35)
\tdetection_ratio = detection_timer / DETECTION_GRACE_SECONDS
\tif detection_timer >= DETECTION_GRACE_SECONDS and detect_cooldown <= 0.0:
\t\tdetection_timer = 0.0
\t\tdetection_ratio = 0.0
\t\tdetect_cooldown = maxf(1.5, 2.0 - float(GameState.caught_count) * 0.25)
\t\tplayer_caught.emit(guard_label)

\tqueue_redraw()

func _draw() -> void:
\t# Wall-clipped radial-gradient flashlight cone (layered translucent polygons)
\tvar ray_pts: Array[Vector2] = []
\tvar segs: int = 20
\tfor i in range(segs + 1):
\t\tvar a: float = facing - fov_angle * 0.5 + fov_angle * (float(i) / float(segs))
\t\tray_pts.append(_ray_end(a) - position)
\tif ray_pts.size() > 2:
\t\tvar scales: Array[float] = [1.0, 0.72, 0.42]
\t\tvar cols: Array[Color] = [
\t\t\tColor(0.831, 0.608, 0.259, 0.12),
\t\t\tColor(0.831, 0.608, 0.259, 0.20),
\t\t\tColor(0.961, 0.878, 0.647, 0.30),
\t\t]
\t\tfor layer_i in range(3):
\t\t\tvar sc: float = scales[layer_i]
\t\t\tvar poly := PackedVector2Array()
\t\t\tpoly.append(Vector2.ZERO)
\t\t\tfor rp in ray_pts:
\t\t\t\tpoly.append(rp * sc)
\t\t\tvar c: Color = cols[layer_i]
\t\t\tif alert_timer > 0.0 or detection_ratio > 0.05:
\t\t\t\tvar alert_c := Color(0.878, 0.251, 0.188, minf(0.68, c.a + 0.16))
\t\t\t\tc = c.lerp(alert_c, clampf(detection_ratio if detection_ratio > 0.05 else 0.75, 0.0, 1.0))
\t\t\tdraw_colored_polygon(poly, c)
\t\tif player_ref != null and position.distance_to(player_ref.global_position) <= fov_range * 1.6:
\t\t\tvar edge_col := Color(0.839, 0.204, 0.165, 0.45) if detection_ratio > 0.1 else Color(0.910, 0.773, 0.278, 0.28)
\t\t\tdraw_dashed_line(Vector2.ZERO, ray_pts[0], edge_col, 1.0, 4.0)
\t\t\tdraw_dashed_line(Vector2.ZERO, ray_pts[ray_pts.size() - 1], edge_col, 1.0, 4.0)

\t# Detection grace ring (yellow -> crimson over 1.0s)
\tif detection_ratio > 0.02:
\t\tvar rc := Color(0.949, 0.816, 0.349, 0.95).lerp(Color(0.839, 0.204, 0.165, 1.0), detection_ratio)
\t\tdraw_arc(Vector2.ZERO, 19.0, -PI * 0.5, -PI * 0.5 + TAU * detection_ratio, 32, rc, 3.0)

\t# Crisp Web-matched guard body
\tvar fill_c := Color(0.298, 0.263, 0.220, 1.0) if guard_kind == "mat_tham" else Color(0.200, 0.220, 0.161, 1.0)
\tdraw_circle(Vector2.ZERO, 12.0, fill_c)
\tdraw_arc(Vector2.ZERO, 12.0, 0.0, TAU, 24, Color(0.722, 0.145, 0.118, 1.0), 2.0)

\t# Multi-state overhead alert indicator
\tvar show_q: bool = (player_ref != null and position.distance_to(player_ref.global_position) < fov_range * 1.15)
\tif ai_state == "smoke_break":
\t\tvar wisp_y: float = fmod(_smoke_time * 16.0, 18.0)
\t\tvar wisp_a: float = maxf(0.10, 0.55 - wisp_y / 28.0)
\t\tdraw_circle(Vector2(7.0 + sin(_smoke_time * 4.0) * 3.0, -12.0 - wisp_y), 3.2, Color(0.843, 0.831, 0.800, wisp_a))
\t\tdraw_circle(Vector2(4.0 + cos(_smoke_time * 3.5) * 4.0, -18.0 - wisp_y * 0.7), 2.4, Color(0.843, 0.831, 0.800, wisp_a))
\t\tdraw_string(ThemeDB.fallback_font, Vector2(-12, -19), "~", HORIZONTAL_ALIGNMENT_CENTER, 24.0, 14, Color(0.788, 0.745, 0.659, 1.0))
\telif detection_ratio > 0.35:
\t\tdraw_string(ThemeDB.fallback_font, Vector2(-12, -20), "!", HORIZONTAL_ALIGNMENT_CENTER, 24.0, 16, Color(0.839, 0.204, 0.165, 1.0))
\telif ai_state == "investigate" or alert_timer > 0.0:
\t\tdraw_string(ThemeDB.fallback_font, Vector2(-14, -20), "?!", HORIZONTAL_ALIGNMENT_CENTER, 28.0, 15, Color(0.839, 0.204, 0.165, 1.0))
\telif ai_state == "suspicious" or ai_state == "lost_sight" or show_q:
\t\tdraw_string(ThemeDB.fallback_font, Vector2(-12, -19), "?", HORIZONTAL_ALIGNMENT_CENTER, 24.0, 13, Color(0.831, 0.608, 0.259, 1.0))
`;
}

function buildAmbientNpcGd(): string {
  return `extends Node2D

const CHAT_LINES_NIGHT: Array[String] = [
\t"Nhớ đóng kín cửa sổ nhé...",
\t"Lính tuần vừa rẽ qua ngõ.",
\t"Gạo tháng này lại tăng nữa.",
\t"Khuya rồi, giữ im lặng.",
\t"Đợi tin ngoài bãi sông...",
]

const CHAT_LINES_DAY: Array[String] = [
\t"Tin Nhật đầu hàng lan khắp rồi!",
\t"Chiều nay nhớ ra Nhà hát Lớn!",
\t"Cả phố rộn ràng chưa từng thấy.",
\t"Chuẩn bị cờ đỏ đi bà con!",
\t"Đoàn thanh niên sắp đi qua!",
]

var walk_speed: float = 34.0
var pause_timer: float = 0.0
var bob_phase: float = 0.0
var phase: float = 0.0
var role: String = "civilian"
var emotion: String = ""
var has_red_flag: bool = false
var role_color: Color = Color(0.553, 0.510, 0.447, 1.0)
var home_pos: Vector2 = Vector2.ZERO
var target_pos: Vector2 = Vector2.ZERO
var walls: Array[Rect2] = []
var room_w: float = 1280.0
var room_h: float = 720.0
var is_night_room: bool = true
var time_sec: float = 0.0
var chat_timer: float = 0.0
var chat_cooldown: float = 4.0
var chat_line: String = ""
var step_pulse: float = 0.0
var _step_accum: float = 0.0
var is_recruit: bool = false
var recruit_stage: String = "idle"
var recruit_delay: float = 0.0
var recruit_leader_pos: Vector2 = Vector2.ZERO
var recruit_flag_pos: Vector2 = Vector2.ZERO
var recruit_exit_pos: Vector2 = Vector2.ZERO
var player_ref: Node2D = null
var rng := RandomNumberGenerator.new()

func setup(data: Dictionary, wall_rects: Array[Rect2] = [], rw: float = 1280.0, rh: float = 720.0, p_is_night: bool = true, player_node: Node2D = null) -> void:
\trng.randomize()
\tplayer_ref = player_node
\trole = str(data.get("role", "civilian"))
\temotion = str(data.get("emotion", ""))
\thas_red_flag = bool(data.get("hasRedFlag", false))
\twalk_speed = float(data.get("speed", 34.0))
\trole_color = Color.from_string(str(data.get("color", "#8D8272")), Color(0.553, 0.510, 0.447, 1.0))
\twalls = wall_rects
\troom_w = rw
\troom_h = rh
\tis_night_room = p_is_night
\tphase = rng.randf_range(0.0, TAU)
\tchat_cooldown = rng.randf_range(3.0, 9.0)

\tvar raw_wps_v: Variant = data.get("waypoints", [])
\tvar raw_wps: Array = raw_wps_v if raw_wps_v is Array else []
\tif raw_wps.size() > 0 and raw_wps[0] is Dictionary:
\t\tvar wp0: Dictionary = raw_wps[0]
\t\tposition = Vector2(float(wp0.get("x", 160)), float(wp0.get("y", 160)))
\telse:
\t\tposition = Vector2(float(data.get("x", 160)), float(data.get("y", 160)))
\thome_pos = position
\ttarget_pos = position
\t_pick_wander_target()
\tqueue_redraw()

func _pick_wander_target() -> void:
\tif role == "poor" or role == "crowd":
\t\ttarget_pos = position
\t\treturn
\tfor _i in range(8):
\t\tvar cand := home_pos + Vector2(rng.randf_range(-130.0, 130.0), rng.randf_range(-90.0, 90.0))
\t\tcand.x = clampf(cand.x, 70.0, maxf(100.0, room_w - 70.0))
\t\tcand.y = clampf(cand.y, 70.0, maxf(100.0, room_h - 70.0))
\t\tvar blocked: bool = false
\t\tfor r in walls:
\t\t\tif r.grow(14.0).has_point(cand):
\t\t\t\tblocked = true
\t\t\t\tbreak
\t\tif not blocked:
\t\t\ttarget_pos = cand
\t\t\treturn

func setup_recruit(start_pos: Vector2, leader_pos: Vector2, flag_pos: Vector2, exit_pos: Vector2, p_color: Color, delay_sec: float, player_node: Node2D = null) -> void:
\trng.randomize()
\tplayer_ref = player_node
\tis_recruit = true
\trecruit_stage = "wait"
\trecruit_delay = delay_sec
\trecruit_leader_pos = leader_pos
\trecruit_flag_pos = flag_pos
\trecruit_exit_pos = exit_pos
\trole = "youth"
\trole_color = p_color
\thas_red_flag = false
\twalk_speed = 68.0
\tposition = start_pos
\thome_pos = start_pos
\ttarget_pos = leader_pos
\tphase = rng.randf_range(0.0, TAU)
\tchat_cooldown = 999.0
\tqueue_redraw()

func _process(delta: float) -> void:
\tstep_pulse = maxf(0.0, step_pulse - delta * 3.0)
\ttime_sec += delta
\tif is_recruit:
\t\tif recruit_stage == "wait":
\t\t\trecruit_delay -= delta
\t\t\tif recruit_delay <= 0.0:
\t\t\t\trecruit_stage = "to_leader"
\t\t\t\tchat_line = "Cho tôi gia nhập đoàn!"
\t\t\t\tchat_timer = 2.6
\t\telif recruit_stage == "to_leader":
\t\t\t_move_recruit_toward(recruit_leader_pos, delta)
\t\t\tif position.distance_to(recruit_leader_pos) <= 22.0:
\t\t\t\trecruit_stage = "to_flag"
\t\t\t\tchat_line = "Ra nhận cờ đỏ sao vàng!"
\t\t\t\tchat_timer = 2.4
\t\telif recruit_stage == "to_flag":
\t\t\t_move_recruit_toward(recruit_flag_pos, delta)
\t\t\tif position.distance_to(recruit_flag_pos) <= 22.0:
\t\t\t\thas_red_flag = true
\t\t\t\trecruit_stage = "march_out"
\t\t\t\tchat_line = "Tiến về Tràng Tiền!"
\t\t\t\tchat_timer = 2.6
\t\telif recruit_stage == "march_out":
\t\t\t_move_recruit_toward(recruit_exit_pos, delta)
\t\t\tif position.distance_to(recruit_exit_pos) <= 18.0:
\t\t\t\tposition = home_pos
\t\t\t\thas_red_flag = false
\t\t\t\trecruit_stage = "wait"
\t\t\t\trecruit_delay = rng.randf_range(2.5, 6.0)
\t\tif chat_timer > 0.0:
\t\t\tchat_timer -= delta
\t\t\tif chat_timer <= 0.0:
\t\t\t\tchat_line = ""
\t\tqueue_redraw()
\t\treturn

\tif player_ref != null and is_instance_valid(player_ref) and position.distance_to(player_ref.global_position) > 360.0:
\t\treturn
\tif chat_timer > 0.0:
\t\tchat_timer -= delta
\t\tif chat_timer <= 0.0:
\t\t\tchat_line = ""
\t\t\tchat_cooldown = rng.randf_range(5.0, 12.0)
\telif role != "poor":
\t\tchat_cooldown -= delta
\t\tif chat_cooldown <= 0.0:
\t\t\tvar pool: Array[String] = CHAT_LINES_NIGHT if is_night_room else CHAT_LINES_DAY
\t\t\tchat_line = pool[rng.randi_range(0, pool.size() - 1)]
\t\t\tchat_timer = 2.8

\tif role != "poor" and role != "crowd" and chat_timer <= 0.0:
\t\tif pause_timer > 0.0:
\t\t\tpause_timer -= delta
\t\telse:
\t\t\tvar prev_p: Vector2 = position
\t\t\tvar diff: Vector2 = target_pos - position
\t\t\tif diff.length() <= maxf(4.0, walk_speed * delta):
\t\t\t\tpause_timer = rng.randf_range(1.1, 2.8)
\t\t\t\t_pick_wander_target()
\t\t\telse:
\t\t\t\tvar next_p: Vector2 = position + diff.normalized() * (walk_speed * delta)
\t\t\t\tvar blocked: bool = false
\t\t\t\tfor r in walls:
\t\t\t\t\tif r.grow(10.0).has_point(next_p):
\t\t\t\t\t\tblocked = true
\t\t\t\t\t\tbreak
\t\t\t\tif blocked:
\t\t\t\t\t_pick_wander_target()
\t\t\t\telse:
\t\t\t\t\tposition = next_p
\t\t\t\t\tbob_phase += delta * 8.0
\t\t\t\t\t_step_accum += position.distance_to(prev_p)
\t\t\t\t\tif _step_accum >= 44.0:
\t\t\t\t\t\t_step_accum = 0.0
\t\t\t\t\t\tstep_pulse = 1.0
\tqueue_redraw()

func _move_recruit_toward(dest: Vector2, delta: float) -> void:
\tvar prev_p: Vector2 = position
\tvar d: Vector2 = dest - position
\tif d.length() > 2.0:
\t\tposition += d.normalized() * minf(d.length(), walk_speed * delta)
\t\tbob_phase += delta * 9.5
\t\t_step_accum += position.distance_to(prev_p)
\t\tif _step_accum >= 44.0:
\t\t\t_step_accum = 0.0
\t\t\tstep_pulse = 1.0

func _emotion_offset() -> Vector2:
\tif emotion == "fear":
\t\treturn Vector2(sin(time_sec * 32.0 + phase * 3.0) * 1.65, cos(time_sec * 27.0 + phase) * 0.45)
\tif emotion == "determined":
\t\treturn Vector2(0.0, -absf(sin(time_sec * 5.2 + phase)) * 6.5)
\treturn Vector2.ZERO

func _draw() -> void:
\tvar is_walking: bool = (pause_timer <= 0.0 and chat_timer <= 0.0 and role != "poor" and role != "crowd")
\tvar bob: float = sin(bob_phase) * 1.4 if is_walking else 0.0
\tvar emo: Vector2 = _emotion_offset()
\tvar dx: float = emo.x
\tvar dy: float = bob + emo.y

\t# Contact shadow
\tdraw_set_transform(Vector2(0.0, 12.0), 0.0, Vector2(1.0, 0.45))
\tdraw_circle(Vector2.ZERO, 10.0, Color(0.0, 0.0, 0.0, 0.38))
\tdraw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

\tif role == "poor":
\t\tdraw_set_transform(Vector2(dx, 4.0 + dy), 0.0, Vector2(1.0, 0.76))
\t\tdraw_circle(Vector2.ZERO, 8.5, Color(0.290, 0.255, 0.216, 1.0))
\t\tdraw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
\t\tdraw_circle(Vector2(-3.0 + dx, -2.0 + dy), 4.5, Color(0.812, 0.765, 0.690, 1.0))
\t\treturn

\tdraw_rect(Rect2(-6.0 + dx, -5.0 + dy, 12.0, 15.0), role_color, true)
\tdraw_circle(Vector2(dx, -10.0 + dy), 6.5, Color(0.918, 0.886, 0.816, 1.0))

\tif emotion == "fear":
\t\tvar sw_col := Color(0.706, 0.824, 0.902, 0.72)
\t\tdraw_line(Vector2(-10.0 + dx, -13.0 + dy), Vector2(-12.0 + dx, -10.0 + dy), sw_col, 1.0)
\t\tdraw_line(Vector2(10.0 + dx, -13.0 + dy), Vector2(12.0 + dx, -10.0 + dy), sw_col, 1.0)

\tif has_red_flag:
\t\tdraw_line(Vector2(7.0 + dx, 6.0 + dy), Vector2(7.0 + dx, -17.0 + dy), Color(0.620, 0.482, 0.310, 1.0), 1.5)
\t\tdraw_rect(Rect2(7.0 + dx, -17.0 + dy, 10.0, 7.0), Color(0.839, 0.204, 0.165, 1.0), true)
\t\tdraw_rect(Rect2(11.0 + dx, -15.0 + dy, 2.0, 2.0), Color(0.910, 0.773, 0.278, 1.0), true)

\tif chat_line != "":
\t\tvar font: Font = ThemeDB.fallback_font
\t\tvar tw: float = maxf(68.0, float(chat_line.length()) * 5.2 + 12.0)
\t\tvar bx: float = -tw * 0.5
\t\tvar by: float = -34.0 + dy
\t\tdraw_rect(Rect2(bx, by, tw, 15.0), Color(0.059, 0.051, 0.043, 0.90), true)
\t\tdraw_rect(Rect2(bx, by, tw, 15.0), Color(0.831, 0.608, 0.259, 0.65), false, 1.0)
\t\tdraw_string(font, Vector2(bx, by + 11.0), chat_line, HORIZONTAL_ALIGNMENT_CENTER, tw, 9, Color(0.918, 0.886, 0.816, 1.0))
`;
}

function buildRoomControllerGd(): string {
  return `extends Node2D

signal door_triggered(target_room: String, spawn: Vector2)
signal encounter_triggered(encounter_id: String)
signal stance_changed(stance: String, noise_level: float, holding_breath: bool, breath_stamina: float)
signal pasting_changed(label: String, progress: float)
signal minimap_updated(data: Dictionary)
signal detection_updated(ratio: float, silent: bool)
signal guard_spotted_for_heartbeat(guard_label: String)

@export var room_id: String = "ch1_gac_tro"
@export var standalone_preview: bool = false

const UiTheme = preload("res://scripts/ui_theme.gd")
const PlayerScript = preload("res://scripts/player.gd")
const GuardScript = preload("res://scripts/guard.gd")
const AmbientNpcScript = preload("res://scripts/ambient_npc.gd")
const EXPLORE_CELL: float = 32.0
const RUMOR_INTERVAL_SECONDS: float = 20.0

func _get_fog_shader_code() -> String:
\tvar lines := PackedStringArray([
\t\t"shader_type canvas_item;",
\t\t"uniform vec2 player_uv = vec2(0.5, 0.5);",
\t\t"uniform vec2 vp_size = vec2(1280.0, 720.0);",
\t\t"uniform float is_night = 1.0;",
\t\t"uniform float fog_radius = 180.0;",
\t\t"void fragment() {",
\t\t"\tvec2 p_px = player_uv * vp_size;",
\t\t"\tvec2 cur_px = UV * vp_size;",
\t\t"\tfloat d = distance(cur_px, p_px);",
\t\t"\tif (is_night > 0.5) {",
\t\t"\t\tfloat r0 = fog_radius * 0.36;",
\t\t"\t\tfloat r1 = fog_radius * 1.15;",
\t\t"\t\tfloat t = clamp((d - r0) / max(1.0, r1 - r0), 0.0, 1.0);",
\t\t"\t\tfloat a;",
\t\t"\t\tif (t < 0.55) {",
\t\t"\t\t\ta = mix(0.0, 0.78, t / 0.55);",
\t\t"\t\t} else {",
\t\t"\t\t\ta = mix(0.78, 0.992, (t - 0.55) / 0.45);",
\t\t"\t\t}",
\t\t"\t\tCOLOR = vec4(0.016, 0.014, 0.014, a);",
\t\t"\t} else {",
\t\t"\t\tfloat vig_r = min(vp_size.x, vp_size.y) * 0.65;",
\t\t"\t\tfloat t = clamp((d - vig_r) / max(1.0, vig_r * 0.9), 0.0, 1.0);",
\t\t"\t\tCOLOR = vec4(0.043, 0.039, 0.035, t * 0.08);",
\t\t"\t}",
\t\t"}",
\t])
\treturn "\\n".join(lines)

var room_data: Dictionary = {}
var wall_rects: Array[Rect2] = []
var shadow_rects: Array[Rect2] = []
var shadow_kinds: Array[String] = []
var ambush_rects: Array[Rect2] = []
var hazard_list: Array = []
var prop_list: Array = []
var poster_list: Array = []
var guard_nodes: Array = []
var ambient_npc_nodes: Array = []
var player: CharacterBody2D = null
var nearby_target: Dictionary = {}
var hovered_target_id: String = ""
var input_blocked: bool = false
var pulse_time: float = 0.0
var rumor_timer: float = 0.0
var rumor_index: int = 0
var explored_by_room: Dictionary = {}
var _obj_target: Dictionary = {}

var _tick_accum: float = 0.0
var _paste_sfx_accum: float = 0.0
var _distract_cooldown: float = 0.0
var _noise_ripple: Dictionary = {}
var _intro_brighten_active: bool = false
var _intro_brighten_prog: float = 1.0

# Poster pasting timer
var pasting_active: bool = false
var pasting_spot: Dictionary = {}
var pasting_elapsed: float = 0.0
var pasting_duration: float = 1.2
var pasting_label_text: String = ""

# True circular screen-space Fog of War + Danger Border overlay
var fog_layer: CanvasLayer = null
var fog_rect: ColorRect = null
var fog_mat: ShaderMaterial = null
var danger_border: Control = null
var _nearest_guard_dist: float = 9999.0
var _max_warning: float = 0.0
var _max_det_ratio: float = 0.0

# Standalone helpers (only created when launching a map scene directly via F6)
var local_hud: CanvasLayer = null
var local_dialogue: CanvasLayer = null
var local_route_map: CanvasLayer = null
var local_cinematic: CanvasLayer = null

func _ready() -> void:
\t_build_fog_layer()
\tGameState.noise_alert_requested.connect(_on_external_noise_alert)
\tif standalone_preview:
\t\tGameState.room_id = room_id
\t\tvar r0: Dictionary = GameState.get_room(room_id)
\t\tvar sp0_raw: Variant = r0.get("defaultSpawn", {"x": 160, "y": 160})
\t\tvar sp0: Dictionary = sp0_raw if sp0_raw is Dictionary else {"x": 160, "y": 160}
\t\tGameState.player_pos = Vector2(float(sp0.get("x", 160)), float(sp0.get("y", 160)))
\t\tvar hud_res: Resource = load("res://scripts/hud_ui.gd")
\t\tvar dlg_res: Resource = load("res://scripts/dialogue_ui.gd")
\t\tvar rm_res: Resource = load("res://scripts/route_map_ui.gd")
\t\tvar cin_res: Resource = load("res://scripts/cinematic_ui.gd")
\t\tif hud_res is GDScript:
\t\t\tlocal_hud = hud_res.new()
\t\t\tadd_child(local_hud)
\t\tif dlg_res is GDScript:
\t\t\tlocal_dialogue = dlg_res.new()
\t\t\tadd_child(local_dialogue)
\t\tif rm_res is GDScript:
\t\t\tlocal_route_map = rm_res.new()
\t\t\tadd_child(local_route_map)
\t\tif cin_res is GDScript:
\t\t\tlocal_cinematic = cin_res.new()
\t\t\tadd_child(local_cinematic)
\t\tif local_dialogue != null:
\t\t\tlocal_dialogue.encounter_closed.connect(_on_standalone_dialogue_closed)
\t\tif local_route_map != null:
\t\t\tlocal_route_map.closed.connect(_on_standalone_route_closed)
\t\tif local_cinematic != null:
\t\t\tlocal_cinematic.sequence_completed.connect(_on_standalone_cinematic_done)
\t\tif local_hud != null:
\t\t\tlocal_hud.interact_pressed.connect(trigger_nearby)
\t\t\tlocal_hud.skip_map_pressed.connect(_on_standalone_skip)
\t\t\tlocal_hud.route_map_pressed.connect(_on_standalone_route_open)
\t\t\tlocal_hud.pause_toggled.connect(set_input_blocked)
\t\t\tlocal_hud.heartbeat_won.connect(_on_standalone_hb_won)
\t\t\tlocal_hud.heartbeat_failed.connect(_on_standalone_hb_failed)
\t\t\tstance_changed.connect(local_hud.update_stance)
\t\t\tpasting_changed.connect(local_hud.update_pasting)
\t\tencounter_triggered.connect(_on_standalone_encounter)
\t\tdoor_triggered.connect(_on_standalone_room_change)
\t\tGameState.room_change_requested.connect(_on_standalone_room_change)
\t\tGameState.cinematic_requested.connect(_on_standalone_cinematic_req)
\t\tbuild_room(room_id, GameState.player_pos)

func _on_standalone_dialogue_closed(_closing_id: String) -> void:
\tset_input_blocked(false)
\tif local_hud != null:
\t\tlocal_hud.set_encounter_open(false)

func _on_standalone_skip() -> void:
\tGameState.skip_to_next_map()

func _on_standalone_route_open() -> void:
\tif local_route_map != null:
\t\tset_input_blocked(true)
\t\tlocal_route_map.open_view()

func _on_standalone_route_closed() -> void:
\tset_input_blocked(false)

func _on_standalone_cinematic_req(seq_id: String) -> void:
\tif local_cinematic != null:
\t\tset_input_blocked(true)
\t\tlocal_cinematic.play(seq_id)

func _on_standalone_cinematic_done(_seq_id: String) -> void:
\tset_input_blocked(false)

func _on_standalone_encounter(eid: String) -> void:
\tset_input_blocked(true)
\tif local_hud != null:
\t\tlocal_hud.set_encounter_open(true)
\tif local_dialogue != null:
\t\tlocal_dialogue.open_encounter(eid)

func _on_standalone_room_change(next_id: String, next_spawn: Vector2) -> void:
\tGameState.set_current_room(next_id, next_spawn)
\tbuild_room(next_id, next_spawn)

func _on_player_stance_changed(st: String, nl: float, hb: bool, bs: float) -> void:
\tstance_changed.emit(st, nl, hb, bs)

func _on_guard_caught(lbl: String) -> void:
\tSoundEngine.play_sfx("alert")
\tif standalone_preview and local_hud != null:
\t\tset_input_blocked(true)
\t\tlocal_hud.start_heartbeat_duel(lbl)
\telse:
\t\tguard_spotted_for_heartbeat.emit(lbl)

func _on_standalone_hb_won() -> void:
\tset_input_blocked(false)
\ton_heartbeat_won_relief()

func _on_standalone_hb_failed(reason: Dictionary) -> void:
\tGameState.game_over_requested.emit(reason)

func on_heartbeat_won_relief() -> void:
\tfor g in guard_nodes:
\t\tif is_instance_valid(g):
\t\t\tg.detect_cooldown = 2.4
\t\t\tg.detection_timer = 0.0
\t\t\tg.detection_ratio = 0.0
\t\t\tif player != null and g.position.distance_to(player.global_position) < 280.0:
\t\t\t\tg.ai_state = "lost_sight"
\t\t\t\tg.lost_sight_timer = 2.2
\t\t\t\tg.alert_timer = 0.0

func start_intro_brighten() -> void:
\t_intro_brighten_active = true
\t_intro_brighten_prog = 0.0

func _build_fog_layer() -> void:
\tfog_layer = CanvasLayer.new()
\tfog_layer.layer = 5
\tadd_child(fog_layer)

\tvar shader := Shader.new()
\tshader.code = _get_fog_shader_code()
\tfog_mat = ShaderMaterial.new()
\tfog_mat.shader = shader

\tfog_rect = ColorRect.new()
\tfog_rect.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\tfog_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
\tfog_rect.material = fog_mat
\tfog_layer.add_child(fog_rect)

\tdanger_border = Control.new()
\tdanger_border.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\tdanger_border.mouse_filter = Control.MOUSE_FILTER_IGNORE
\tdanger_border.draw.connect(_draw_danger_border)
\tfog_layer.add_child(danger_border)

func _draw_danger_border() -> void:
\tif room_data.is_empty():
\t\treturn
\tvar vp: Vector2 = danger_border.size
\tif vp.x < 4.0 or vp.y < 4.0:
\t\treturn
\tvar is_night: bool = bool(room_data.get("isNight", true))
\tvar mode: String = str(room_data.get("lightingMode", "tunnel"))
\tvar is_celeb: bool = (room_id == "ch3_dem_19_8" or room_id == "ch3_ba_dinh")

\t# Diagonal atmospheric shafts on non-night maps
\tif not is_night:
\t\tvar sh_a: float = 0.075 + sin(pulse_time * 0.7) * 0.025
\t\tvar sh_col := Color(0.961, 0.769, 0.412, sh_a) if mode == "sunlit" else Color(0.839, 0.353, 0.310, sh_a)
\t\tfor r_idx in range(3):
\t\t\tvar rx: float = (float(r_idx) * vp.x) / 2.6 + sin(pulse_time * 0.25 + float(r_idx)) * 35.0 - 60.0
\t\t\tdanger_border.draw_colored_polygon(PackedVector2Array([Vector2(rx, 0), Vector2(rx + 120, 0), Vector2(rx - 140, vp.y), Vector2(rx - 260, vp.y)]), sh_col)

\t# Drifting crimson embers, autumn petals & ash flecks (Web parity)
\tfor i in range(42):
\t\tvar base_x: float = float((i * 97) % 1440)
\t\tvar base_y: float = float((i * 173) % 900)
\t\tvar ps: float = 0.9 + float(i % 4) * 0.55
\t\tvar pv: float = 9.0 + float(i % 5) * 4.5
\t\tvar ph: float = float(i) * 1.17
\t\tvar dx: float = fposmod(base_x - pulse_time * pv * (0.55 if is_night else 0.85) + sin(pulse_time * 1.4 + ph) * 26.0, vp.x)
\t\tvar dy: float = (vp.y - fposmod(base_y + pulse_time * pv * 1.1, vp.y)) if is_night else fposmod(base_y + pulse_time * pv * 0.95, vp.y)
\t\tvar pa: float = 0.28 + 0.35 * ((sin(pulse_time * 2.2 + ph) + 1.0) * 0.5)
\t\tif (i % 5 == 0) or (is_celeb and i % 3 == 0):
\t\t\tdanger_border.draw_set_transform(Vector2(dx, dy), pulse_time * 1.5 + ph, Vector2(2.1, 1.0))
\t\t\tdanger_border.draw_circle(Vector2.ZERO, ps * 1.15, Color(0.839, 0.204, 0.165, pa * (1.1 if is_celeb else 0.85)))
\t\t\tdanger_border.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
\t\telif (not is_night) and (i % 3 == 0):
\t\t\tdanger_border.draw_set_transform(Vector2(dx, dy), pulse_time * 1.2 + ph, Vector2(1.9, 0.9))
\t\t\tdanger_border.draw_circle(Vector2.ZERO, ps, Color(0.910, 0.773, 0.278, pa * 0.78))
\t\t\tdanger_border.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
\t\telse:
\t\t\tvar ash_c := Color(0.918, 0.886, 0.816, pa * 0.55) if is_night else Color(0.961, 0.878, 0.647, pa * 0.45)
\t\t\tdanger_border.draw_rect(Rect2(dx, dy, ps * 1.2, ps * 1.2), ash_c, true)

\tif not is_night or _nearest_guard_dist >= 360.0:
\t\t_draw_objective_edge_arrow(vp)
\t\treturn
\tvar intensity: float = clampf(1.0 - _nearest_guard_dist / 360.0, 0.15, 1.0)
\tvar pulse: float = (sin(pulse_time * (4.0 + intensity * 6.0)) + 1.0) * 0.5
\tvar is_danger: bool = (_max_warning > 0.65 or _nearest_guard_dist < 175.0 or _max_det_ratio > 0.1)
\tvar col := Color(0.839, 0.204, 0.165, 0.35 + pulse * 0.45) if is_danger else Color(0.918, 0.886, 0.816, 0.15 + pulse * 0.20)
\tvar lw: float = 4.0 if is_danger else 2.0
\tdanger_border.draw_rect(Rect2(8.0, 8.0, maxf(0.0, vp.x - 16.0), maxf(0.0, vp.y - 16.0)), col, false, lw)
\t_draw_objective_edge_arrow(vp)
\tif _intro_brighten_active:
\t\tvar fade_a: float = pow(1.0 - clampf(_intro_brighten_prog, 0.0, 1.0), 1.6)
\t\tdanger_border.draw_rect(Rect2(0.0, 0.0, vp.x, vp.y), Color(0.024, 0.020, 0.018, fade_a), true)

func _draw_objective_edge_arrow(vp: Vector2) -> void:
\tif _obj_target.is_empty() or input_blocked or player == null:
\t\treturn
\tvar tx: float = float(_obj_target.get("x", 0.0))
\tvar ty: float = float(_obj_target.get("y", 0.0))
\tvar screen_p: Vector2 = get_viewport().get_canvas_transform() * Vector2(tx, ty)
\tvar pad_x: float = 56.0
\tvar pad_top: float = 128.0
\tvar pad_bot: float = 104.0
\tif screen_p.x >= pad_x and screen_p.x <= vp.x - pad_x and screen_p.y >= pad_top and screen_p.y <= vp.y - pad_bot:
\t\tvar ay: float = maxf(76.0, screen_p.y - 36.0 + sin(pulse_time * 5.2) * 5.0)
\t\tvar ax: float = screen_p.x
\t\tvar wp := PackedVector2Array([Vector2(ax, ay + 14.0), Vector2(ax - 8.5, ay), Vector2(ax + 8.5, ay)])
\t\tdanger_border.draw_colored_polygon(wp, Color(0.949, 0.816, 0.349, 0.96))
\t\treturn
\tvar center: Vector2 = vp * 0.5
\tvar dir: Vector2 = (screen_p - center).normalized()
\tvar rx: float = (vp.x * 0.5 - pad_x) / maxf(0.001, absf(dir.x))
\tvar ry: float = ((vp.y - pad_top - pad_bot) * 0.5) / maxf(0.001, absf(dir.y))
\tvar edge_p: Vector2 = center + dir * minf(rx, ry)
\tedge_p.x = clampf(edge_p.x, pad_x, vp.x - pad_x)
\tedge_p.y = clampf(edge_p.y, pad_top, vp.y - pad_bot)
\tif edge_p.x > vp.x - 360.0 and edge_p.y < 200.0:
\t\tedge_p.y = 200.0
\tvar ang: float = dir.angle()
\tvar pts := PackedVector2Array([
\t\tedge_p + Vector2.from_angle(ang) * 14.0,
\t\tedge_p + Vector2.from_angle(ang + 2.4) * 12.0,
\t\tedge_p + Vector2.from_angle(ang - 2.4) * 12.0,
\t])
\tdanger_border.draw_colored_polygon(pts, Color(0.949, 0.816, 0.349, 0.96))
\tvar dist_m: int = int(round(player.global_position.distance_to(Vector2(tx, ty)) / 24.0))
\tdanger_border.draw_string(ThemeDB.fallback_font, edge_p + Vector2(-18.0, 22.0), "%dm" % dist_m, HORIZONTAL_ALIGNMENT_CENTER, 36.0, 10, Color(0.949, 0.816, 0.349, 1.0))

func _is_player_in_ambush() -> bool:
\tif player == null or ambush_rects.is_empty():
\t\treturn false
\tvar ppos: Vector2 = player.global_position
\tfor az in ambush_rects:
\t\tif az.has_point(ppos):
\t\t\treturn true
\treturn false

func _compute_fog_radius() -> float:
\tvar is_night: bool = bool(room_data.get("isNight", true))
\tif not is_night:
\t\treturn 9999.0
\tvar mode: String = str(room_data.get("lightingMode", "tunnel"))
\tvar base: float = 172.0 if mode == "lantern" else 126.0
\tvar ambush_mul: float = 0.72 if _is_player_in_ambush() else 1.0
\treturn base * GameState.get_effective_night_gamma() * ambush_mul

func _update_fog() -> void:
\tif fog_layer == null or fog_mat == null:
\t\treturn
\tif not visible or room_data.is_empty():
\t\tfog_layer.visible = false
\t\treturn
\tfog_layer.visible = true
\tvar vp_size: Vector2 = get_viewport_rect().size
\tif vp_size.x < 2.0 or vp_size.y < 2.0:
\t\treturn
\tvar is_night: bool = bool(room_data.get("isNight", true))
\tfog_mat.set_shader_parameter("vp_size", vp_size)
\tfog_mat.set_shader_parameter("is_night", 1.0 if is_night else 0.0)
\tvar active_zoom: float = 1.6 if vp_size.x < 768.0 else 1.95
\tfog_mat.set_shader_parameter("fog_radius", _compute_fog_radius() * active_zoom)
\tvar p_uv := Vector2(0.5, 0.5)
\tif player != null:
\t\tvar screen_pos: Vector2 = get_viewport().get_canvas_transform() * player.global_position
\t\tp_uv = Vector2(clampf(screen_pos.x / vp_size.x, 0.0, 1.0), clampf(screen_pos.y / vp_size.y, 0.0, 1.0))
\tfog_mat.set_shader_parameter("player_uv", p_uv)
\tif danger_border != null:
\t\tdanger_border.queue_redraw()

func set_camera_active(enabled: bool) -> void:
\tif player != null and player.has_method("set_camera_active"):
\t\tplayer.set_camera_active(enabled)

func set_touch_input(vec: Vector2, breath_held: bool) -> void:
\tif player != null:
\t\tplayer.touch_move_vec = vec
\t\tplayer.touch_breath_held = breath_held

func set_input_blocked(blocked: bool) -> void:
\tinput_blocked = blocked
\tif player != null:
\t\tplayer.input_enabled = not blocked
\tfor g in guard_nodes:
\t\tif is_instance_valid(g):
\t\t\tg.active = not blocked

func build_room(id: String, spawn_pos: Vector2) -> void:
\troom_id = id
\troom_data = GameState.get_room(id)
\twall_rects.clear()
\tshadow_rects.clear()
\tshadow_kinds.clear()
\tambush_rects.clear()
\thazard_list.clear()
\tprop_list.clear()
\tposter_list.clear()
\tguard_nodes.clear()
\tambient_npc_nodes.clear()
\t_noise_ripple = {}
\t_distract_cooldown = 0.0
\tnearby_target = {}
\thovered_target_id = ""
\trumor_timer = 0.0
\tpasting_active = false
\tpasting_changed.emit("", 0.0)
\tvar rw: float = float(room_data.get("width", 1280))
\tvar rh: float = float(room_data.get("height", 720))
\tvar is_night: bool = bool(room_data.get("isNight", true))

\tfor c in get_children():
\t\tif c == local_hud or c == local_dialogue or c == local_route_map or c == local_cinematic or c == fog_layer:
\t\t\tcontinue
\t\tremove_child(c)
\t\tc.queue_free()

\t# Walls physics bodies
\tvar raw_walls_v: Variant = room_data.get("walls", [])
\tvar raw_walls: Array = raw_walls_v if raw_walls_v is Array else []
\tfor w_raw in raw_walls:
\t\tif not (w_raw is Dictionary):
\t\t\tcontinue
\t\tvar w: Dictionary = w_raw
\t\tvar r := Rect2(float(w.get("x", 0)), float(w.get("y", 0)), float(w.get("w", 48)), float(w.get("h", 48)))
\t\twall_rects.append(r)
\t\tvar sb := StaticBody2D.new()
\t\tsb.position = r.position + r.size * 0.5
\t\tvar col := CollisionShape2D.new()
\t\tvar shape := RectangleShape2D.new()
\t\tshape.size = r.size
\t\tcol.shape = shape
\t\tsb.add_child(col)
\t\tadd_child(sb)

\t# Shadows, ambush zones, hazards, props, poster spots
\tvar raw_sh_v: Variant = room_data.get("shadows", [])
\tif raw_sh_v is Array:
\t\tfor sh_raw in raw_sh_v:
\t\t\tif sh_raw is Dictionary:
\t\t\t\tvar sh: Dictionary = sh_raw
\t\t\t\tshadow_rects.append(Rect2(float(sh.get("x", 0)), float(sh.get("y", 0)), float(sh.get("w", 48)), float(sh.get("h", 48))))
\t\t\t\tshadow_kinds.append(str(sh.get("kind", "shadow")))
\tvar raw_az_v: Variant = room_data.get("ambushZones", [])
\tif raw_az_v is Array:
\t\tfor az_raw in raw_az_v:
\t\t\tif az_raw is Dictionary:
\t\t\t\tvar az: Dictionary = az_raw
\t\t\t\tambush_rects.append(Rect2(float(az.get("x", 0)), float(az.get("y", 0)), float(az.get("w", 64)), float(az.get("h", 64))))
\tvar hz_raw_v: Variant = room_data.get("hazards", [])
\thazard_list = hz_raw_v if hz_raw_v is Array else []
\tvar pr_raw_v: Variant = room_data.get("props", [])
\tprop_list = pr_raw_v if pr_raw_v is Array else []
\tvar ps_raw_v: Variant = room_data.get("posterSpots", [])
\tposter_list = ps_raw_v if ps_raw_v is Array else []

\t# Spawn Player
\tplayer = PlayerScript.new()
\tplayer.position = spawn_pos
\tplayer.is_night_room = is_night
\tplayer.z_index = 4
\tplayer.noise_alert.connect(_on_noise_alert)
\tplayer.stance_changed.connect(_on_player_stance_changed)
\tplayer.input_enabled = not input_blocked
\tadd_child(player)
\tplayer.set_camera_active(visible)

\t# Locate optional p2_sq_courier 60px safe-zone
\tvar courier_pos := Vector2(-9999.0, -9999.0)
\tvar courier_r: float = 0.0
\tfor pr_raw in prop_list:
\t\tif pr_raw is Dictionary and str(pr_raw.get("id", "")) == "p2_sq_courier":
\t\t\tcourier_pos = Vector2(float(pr_raw.get("x", 0.0)) + float(pr_raw.get("w", 40.0)) * 0.5, float(pr_raw.get("y", 0.0)) + float(pr_raw.get("h", 40.0)) * 0.5)
\t\t\tcourier_r = 60.0
\t\t\tbreak

\t# Guards
\tvar raw_g_v: Variant = room_data.get("guards", [])
\tif raw_g_v is Array:
\t\tfor g_raw in raw_g_v:
\t\t\tif not (g_raw is Dictionary):
\t\t\t\tcontinue
\t\t\tvar g: Node2D = GuardScript.new()
\t\t\tg.z_index = 3
\t\t\tadd_child(g)
\t\t\tg.setup(g_raw, wall_rects, player, is_night, rw, rh)
\t\t\tg.safe_zone_center = courier_pos
\t\t\tg.safe_zone_radius = courier_r
\t\t\tg.active = not input_blocked
\t\t\tg.player_caught.connect(_on_guard_caught)
\t\t\tguard_nodes.append(g)

\tif player != null:
\t\tplayer.has_guards = not guard_nodes.is_empty()

\t# Ambient NPCs (free-roam wandering + speech bubbles + proximity footsteps)
\tfor n_raw in room_data.get("ambientNpcs", []):
\t\tvar npc: Node2D = AmbientNpcScript.new()
\t\tnpc.z_index = 2
\t\tadd_child(npc)
\t\tnpc.setup(n_raw, wall_rects, rw, rh, is_night, player)
\t\tambient_npc_nodes.append(npc)

\t# Chapter 3 column assembly: animated recruits joining leader & grabbing red star flags
\tif id == "ch3_xuat_quan":
\t\tvar leader_pos := Vector2(640.0, 320.0)
\t\tvar flag_pos := Vector2(820.0, 310.0)
\t\tfor pr_raw in prop_list:
\t\t\tif pr_raw is Dictionary:
\t\t\t\tvar pk: String = str(pr_raw.get("kind", ""))
\t\t\t\tvar pid_k: String = str(pr_raw.get("id", ""))
\t\t\t\tif pk == "flag_stack":
\t\t\t\t\tflag_pos = Vector2(float(pr_raw.get("x", 820.0)) + float(pr_raw.get("w", 40.0)) * 0.5, float(pr_raw.get("y", 310.0)) + float(pr_raw.get("h", 40.0)) * 0.5)
\t\t\t\telif pid_k.find("leader") != -1 or pk == "npc":
\t\t\t\t\tleader_pos = Vector2(float(pr_raw.get("x", 640.0)) + float(pr_raw.get("w", 40.0)) * 0.5, float(pr_raw.get("y", 320.0)) + float(pr_raw.get("h", 40.0)) * 0.5)
\t\tvar r_colors: Array[Color] = [
\t\t\tColor(0.553, 0.510, 0.447, 1.0),
\t\t\tColor(0.451, 0.510, 0.553, 1.0),
\t\t\tColor(0.620, 0.478, 0.357, 1.0),
\t\t\tColor(0.490, 0.431, 0.380, 1.0),
\t\t]
\t\tfor ri in range(4):
\t\t\tvar rnpc: Node2D = AmbientNpcScript.new()
\t\t\trnpc.z_index = 2
\t\t\tadd_child(rnpc)
\t\t\tvar sx_r: float = 140.0 + float(ri % 2) * 56.0
\t\t\tvar sy_r: float = 180.0 + float(ri) * 86.0
\t\t\trnpc.setup_recruit(Vector2(sx_r, sy_r), leader_pos + Vector2(-24.0, float(ri - 1) * 18.0), flag_pos, Vector2(rw - 70.0, sy_r), r_colors[ri], 0.8 + float(ri) * 2.1, player)
\t\t\tambient_npc_nodes.append(rnpc)

\tif not explored_by_room.has(id):
\t\texplored_by_room[id] = {}
\tSoundEngine.set_ambience_mode(SoundEngine.ambience_for_room(id))
\tif standalone_preview:
\t\tvar st_bgm: String = "anthem" if id in ["ch3_xuat_quan", "ch3_trang_tien", "ch3_phu_kham_sai", "ch3_dem_19_8", "ch3_ba_dinh"] else ("night" if is_night else "tense")
\t\tSoundEngine.set_bgm(st_bgm)
\t_obj_target = GameState.get_active_objective_target(room_data)
\t_update_fog()
\tqueue_redraw()

func _on_external_noise_alert(pos: Vector2, msg: String) -> void:
\t_on_noise_alert(pos)
\tif msg != "":
\t\tGameState.toast_requested.emit(msg)

func _on_noise_alert(pos: Vector2) -> void:
\tvar best_g: Node2D = null
\tvar best_d: float = 999999.0
\tfor g in guard_nodes:
\t\tvar d: float = g.position.distance_to(pos)
\t\tif d < best_d:
\t\t\tbest_d = d
\t\t\tbest_g = g
\tif best_g != null and best_d <= 420.0:
\t\tSoundEngine.play_sfx("alert")
\t\tbest_g.alert_to(pos)
\t\tGameState.toast_requested.emit("Tiếng bước chân vang lớn! Lính tuần đang quay lại kiểm tra.")

func _unhandled_input(event: InputEvent) -> void:
\tif input_blocked or not visible:
\t\treturn
\tif event is InputEventKey and event.pressed and not event.echo:
\t\tvar code: Key = event.physical_keycode
\t\tif code == KEY_E or code == KEY_Z or code == KEY_ENTER:
\t\t\ttrigger_nearby()
\t\telif standalone_preview and local_hud != null:
\t\t\tif code == KEY_ESCAPE:
\t\t\t\tif local_dialogue != null and local_dialogue.is_open:
\t\t\t\t\tlocal_dialogue.hide_dialogue(true)
\t\t\t\telif local_hud.is_modal_open():
\t\t\t\t\tlocal_hud.close_modal()
\t\t\t\telse:
\t\t\t\t\tlocal_hud.open_pause()
\t\t\telif code == KEY_C:
\t\t\t\tlocal_hud.open_archive()
\t\t\telif code == KEY_I:
\t\t\t\tlocal_hud.open_inventory()
\t\t\telif code == KEY_M:
\t\t\t\t_on_standalone_route_open()
\telif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
\t\tif player == null:
\t\t\treturn
\t\tvar world_pos: Vector2 = get_global_mouse_position()
\t\tvar clicked: Dictionary = _find_target_at(world_pos, player.global_position, 135.0)
\t\tif not clicked.is_empty():
\t\t\tnearby_target = clicked
\t\t\ttrigger_nearby()

func _process(delta: float) -> void:
\tpulse_time += delta
\tif _distract_cooldown > 0.0:
\t\t_distract_cooldown = maxf(0.0, _distract_cooldown - delta)
\tif not _noise_ripple.is_empty():
\t\t_noise_ripple["age"] = float(_noise_ripple.get("age", 0.0)) + delta
\t\tif float(_noise_ripple["age"]) >= float(_noise_ripple.get("duration", 1.4)):
\t\t\t_noise_ripple = {}
\tif _intro_brighten_active:
\t\t_intro_brighten_prog = minf(1.0, _intro_brighten_prog + delta / 1.4)
\t\tif player != null:
\t\t\tvar cam_n: Camera2D = player.cam if player.cam != null else (player.get_node_or_null("Camera2D") as Camera2D)
\t\t\tif cam_n != null:
\t\t\t\tvar vp_w: float = get_viewport_rect().size.x
\t\t\t\tvar base_z: float = 1.6 if vp_w < 768.0 else 1.95
\t\t\t\tvar e: float = 1.0 - pow(1.0 - _intro_brighten_prog, 3.0)
\t\t\t\tvar z_cur: float = lerpf(base_z * 0.56, base_z, e)
\t\t\t\tcam_n.zoom = Vector2(z_cur, z_cur)
\t\tif _intro_brighten_prog >= 1.0:
\t\t\t_intro_brighten_active = false
\tif player == null or room_data.is_empty():
\t\treturn
\tif visible and not input_blocked:
\t\trumor_timer += delta
\t\tif rumor_timer >= RUMOR_INTERVAL_SECONDS:
\t\t\trumor_timer = 0.0
\t\t\tvar rumor_msg: String = GameState.get_chapter_rumor(GameState.chapter, rumor_index)
\t\t\trumor_index += 1
\t\t\tif rumor_msg != "":
\t\t\t\tGameState.toast_requested.emit(rumor_msg)

\t# Poster pasting progress timer
\tif pasting_active:
\t\tpasting_elapsed += delta
\t\t_paste_sfx_accum += delta
\t\tif _paste_sfx_accum >= 0.24:
\t\t\t_paste_sfx_accum = 0.0
\t\t\tSoundEngine.play_sfx("paste_brush")
\t\tvar pct: float = clampf(pasting_elapsed / maxf(0.2, pasting_duration), 0.0, 1.0)
\t\tpasting_changed.emit(pasting_label_text, pct)
\t\tif pct >= 1.0:
\t\t\tpasting_active = false
\t\t\tpasting_changed.emit("", 0.0)
\t\t\tGameState.mark_wall_posted(str(pasting_spot.get("id", "")), str(pasting_spot.get("label", "")), str(pasting_spot.get("docId", "")))
\t\t\t_on_noise_alert(player.global_position)
\t\t\tset_input_blocked(false)
\t\tqueue_redraw()
\t\treturn

\tvar ppos: Vector2 = player.global_position
\tvar inside_sh: bool = false
\tfor r in shadow_rects:
\t\tif r.has_point(ppos):
\t\t\tinside_sh = true
\t\t\tbreak
\tplayer.in_shadow = inside_sh

\tvar hz_kind: String = ""
\tfor hz_raw in hazard_list:
\t\tvar hz: Dictionary = hz_raw
\t\tvar center := Vector2(float(hz.get("x", 0)), float(hz.get("y", 0)))
\t\tif ppos.distance_to(center) <= float(hz.get("r", 24)) + 10.0:
\t\t\thz_kind = str(hz.get("kind", ""))
\t\t\tbreak
\tplayer.hazard_kind = hz_kind

\t# Track nearest guard distance, detection grace meter, and proximity footsteps
\t_nearest_guard_dist = 9999.0
\t_max_warning = 0.0
\t_max_det_ratio = 0.0
\tvar visible_guards: Array = []
\tvar sight_r: float = _compute_fog_radius() if bool(room_data.get("isNight", true)) else 320.0
\tfor g in guard_nodes:
\t\tif is_instance_valid(g):
\t\t\tvar gd: float = ppos.distance_to(g.position)
\t\t\tif gd < _nearest_guard_dist:
\t\t\t\t_nearest_guard_dist = gd
\t\t\tvar gw: float = float(g.warning_level)
\t\t\tif gw > _max_warning:
\t\t\t\t_max_warning = gw
\t\t\tvar dr: float = float(g.detection_ratio)
\t\t\tif dr > _max_det_ratio:
\t\t\t\t_max_det_ratio = dr
\t\t\tif float(g.step_pulse) > 0.92 and gd < 460.0:
\t\t\t\tg.step_pulse = 0.88
\t\t\t\tvar vol: float = pow(clampf(1.0 - gd / 460.0, 0.0, 1.0), 1.6)
\t\t\t\tSoundEngine.play_sfx_vol("step_guard", vol, randf_range(0.94, 1.06))
\t\t\tif gd <= sight_r * 1.15:
\t\t\t\tvisible_guards.append(g.position)

\tif _max_det_ratio > 0.02 and not input_blocked:
\t\t_tick_accum += delta
\t\tif _tick_accum >= 0.22:
\t\t\t_tick_accum = 0.0
\t\t\tSoundEngine.play_sfx_vol("detect_tick", 0.55 + _max_det_ratio * 0.45, 0.85 + _max_det_ratio * 0.55)
\telse:
\t\t_tick_accum = 0.0

\tvar p_silent_now: bool = bool(player.get("silent_hide"))
\tdetection_updated.emit(_max_det_ratio, p_silent_now)
\tif local_hud != null:
\t\tlocal_hud.set_detection_state(_max_det_ratio, p_silent_now)

\t# Proximity footsteps for walking ambient NPCs & recruits
\tfor npc in ambient_npc_nodes:
\t\tif is_instance_valid(npc) and float(npc.step_pulse) > 0.92:
\t\t\tvar nd: float = ppos.distance_to(npc.position)
\t\t\tif nd < 360.0:
\t\t\t\tnpc.step_pulse = 0.88
\t\t\t\tvar nvol: float = pow(clampf(1.0 - nd / 360.0, 0.0, 1.0), 1.6) * 0.55
\t\t\t\tSoundEngine.play_sfx_vol("step_npc", nvol, randf_range(0.92, 1.08))

\t# Drive water proximity ambience & collect minimap water rects
\tvar min_water_d: float = 9999.0
\tvar water_rects: Array = []
\tvar scenery_v: Variant = room_data.get("scenery", [])
\tif scenery_v is Array:
\t\tfor sc_item in scenery_v:
\t\t\tif sc_item is Dictionary and str(sc_item.get("kind", "")) == "river":
\t\t\t\tvar wr := Rect2(float(sc_item.get("x", 0.0)), float(sc_item.get("y", 0.0)), float(sc_item.get("w", 0.0)), float(sc_item.get("h", 0.0)))
\t\t\t\twater_rects.append(wr)
\t\t\t\tvar wx: float = clampf(ppos.x, wr.position.x, wr.end.x)
\t\t\t\tvar wy: float = clampf(ppos.y, wr.position.y, wr.end.y)
\t\t\t\tvar wd: float = ppos.distance_to(Vector2(wx, wy))
\t\t\t\tif wd < min_water_d:
\t\t\t\t\tmin_water_d = wd
\tvar water_vol: float = pow(clampf(1.0 - min_water_d / 300.0, 0.0, 1.0), 1.35) if min_water_d < 300.0 else 0.0
\tSoundEngine.set_water_proximity(water_vol)

\t# Collect distract props & secret cipher door ping for live-only circular minimap
\tvar distract_pts: Array = []
\tvar secret_ping := Vector2(-1.0, -1.0)
\tvar cipher_solved: bool = GameState.has_flag("sideQuest_CipherSolved")
\tfor pr_m in prop_list:
\t\tif pr_m is Dictionary:
\t\t\tvar pk_m: String = str(pr_m.get("kind", ""))
\t\t\tif pk_m == "distract":
\t\t\t\tdistract_pts.append(Vector2(float(pr_m.get("x", 0.0)) + float(pr_m.get("w", 32.0)) * 0.5, float(pr_m.get("y", 0.0)) + float(pr_m.get("h", 32.0)) * 0.5))
\t\t\telif cipher_solved and str(pr_m.get("id", "")) == "secret_door_cipher":
\t\t\t\tsecret_ping = Vector2(float(pr_m.get("x", 0.0)) + float(pr_m.get("w", 40.0)) * 0.5, float(pr_m.get("y", 0.0)) + float(pr_m.get("h", 40.0)) * 0.5)

\t# Live-only minimap sight radius (NO persistent fog-of-war memory; smaller at night)
\tvar is_night_rm: bool = bool(room_data.get("isNight", true))
\tvar mm_sight_r: float = maxf(82.0, _compute_fog_radius() * 0.72) if is_night_rm else 290.0
\t_obj_target = GameState.get_active_objective_target(room_data)
\tvar obj_vec := Vector2(-1.0, -1.0)
\tif not _obj_target.is_empty():
\t\tobj_vec = Vector2(float(_obj_target.get("x", 0.0)), float(_obj_target.get("y", 0.0)))
\tvar mm_data: Dictionary = {
\t\t"rw": float(room_data.get("width", 1280.0)),
\t\t"rh": float(room_data.get("height", 720.0)),
\t\t"player": ppos,
\t\t"facing": player.get("facing_dir"),
\t\t"sight_r": mm_sight_r,
\t\t"is_night": is_night_rm,
\t\t"walls": wall_rects,
\t\t"waters": water_rects,
\t\t"distracts": distract_pts,
\t\t"guards": visible_guards,
\t\t"obj": obj_vec,
\t\t"secret_ping": secret_ping,
\t}
\tminimap_updated.emit(mm_data)
\tif local_hud != null:
\t\tlocal_hud.update_minimap(mm_data)

\t# Update hovered target & pointer cursor
\tif visible and not input_blocked:
\t\tvar hover: Dictionary = _find_target_at(get_global_mouse_position(), ppos, 135.0)
\t\tif not hover.is_empty():
\t\t\tvar hdata: Dictionary = hover["data"]
\t\t\thovered_target_id = str(hdata.get("id", ""))
\t\t\tInput.set_default_cursor_shape(Input.CURSOR_POINTING_HAND)
\t\telse:
\t\t\thovered_target_id = ""
\t\t\tInput.set_default_cursor_shape(Input.CURSOR_ARROW)
\telse:
\t\thovered_target_id = ""

\t# Blocking guard tripwires (disabled during post-ending Free Roam)
\tif not input_blocked and not GameState.free_roam_mode:
\t\tfor p_raw in prop_list:
\t\t\tvar prop: Dictionary = p_raw
\t\t\tvar auto_flag: String = str(prop.get("autoCallFlag", ""))
\t\t\tif auto_flag == "" or GameState.has_flag(auto_flag):
\t\t\t\tcontinue
\t\t\tvar cx: float = float(prop.get("x", 0)) + float(prop.get("w", 40)) * 0.5
\t\t\tvar cy: float = float(prop.get("y", 0)) + float(prop.get("h", 40)) * 0.5
\t\t\tvar axis: String = str(prop.get("autoCallAxis", ""))
\t\t\tvar thresh: float = float(prop.get("autoCallThreshold", 0))
\t\t\tvar radius: float = float(prop.get("autoCallRadius", 96))
\t\t\tvar hit: bool = ppos.distance_to(Vector2(cx, cy)) <= radius
\t\t\tif axis == "x>" and ppos.x > thresh:
\t\t\t\thit = true
\t\t\telif axis == "y>" and ppos.y > thresh:
\t\t\t\thit = true
\t\t\tif hit:
\t\t\t\tvar msg: String = str(prop.get("autoCallMessage", ""))
\t\t\t\tif msg != "":
\t\t\t\t\tGameState.toast_requested.emit(msg)
\t\t\t\tvar eid: String = str(prop.get("encounterId", ""))
\t\t\t\tif eid != "":
\t\t\t\t\tencounter_triggered.emit(eid)
\t\t\t\tbreak

\tnearby_target = _find_nearby_target(ppos)
\tif local_hud != null:
\t\tlocal_hud.set_prompt(get_prompt_label())
\t_update_fog()
\tqueue_redraw()

func get_prompt_label() -> String:
\treturn str(nearby_target.get("label", ""))

func _find_target_at(click_pos: Vector2, ppos: Vector2, max_player_dist: float) -> Dictionary:
\tfor p_raw in prop_list:
\t\tvar prop: Dictionary = p_raw
\t\tvar pid: String = str(prop.get("id", ""))
\t\tif pid == "bd_beggar" and not GameState.has_flag("sharedTaroCh1"):
\t\t\tcontinue
\t\tif pid == "bd_child" and not GameState.has_flag("helpedChildCh3"):
\t\t\tcontinue
\t\tvar r := Rect2(float(prop.get("x", 0)), float(prop.get("y", 0)), float(prop.get("w", 40)), float(prop.get("h", 40))).grow(16.0)
\t\tif r.has_point(click_pos) and ppos.distance_to(r.get_center()) <= max_player_dist:
\t\t\treturn {"type": "prop", "label": str(prop.get("label", "")), "data": prop}
\tfor s_raw in poster_list:
\t\tvar spot: Dictionary = s_raw
\t\tif GameState.is_poster_posted(str(spot.get("id", ""))):
\t\t\tcontinue
\t\tvar sr := Rect2(float(spot.get("x", 0)), float(spot.get("y", 0)), float(spot.get("w", 44)), float(spot.get("h", 28))).grow(16.0)
\t\tif sr.has_point(click_pos) and ppos.distance_to(sr.get_center()) <= max_player_dist:
\t\t\treturn {"type": "poster", "label": "Dán truyền đơn: " + str(spot.get("label", "")), "data": spot}
\treturn {}

func _find_nearby_target(ppos: Vector2) -> Dictionary:
\tvar best: Dictionary = {}
\tvar best_d: float = 86.0
\tfor p_raw in prop_list:
\t\tvar prop: Dictionary = p_raw
\t\tvar pid: String = str(prop.get("id", ""))
\t\tif pid == "bd_beggar" and not GameState.has_flag("sharedTaroCh1"):
\t\t\tcontinue
\t\tif pid == "bd_child" and not GameState.has_flag("helpedChildCh3"):
\t\t\tcontinue
\t\tvar r := Rect2(float(prop.get("x", 0)), float(prop.get("y", 0)), float(prop.get("w", 40)), float(prop.get("h", 40)))
\t\tvar center: Vector2 = r.position + r.size * 0.5
\t\tvar d: float = ppos.distance_to(center) - maxf(r.size.x, r.size.y) * 0.32
\t\tif d < best_d:
\t\t\tbest_d = d
\t\t\tbest = {"type": "prop", "label": str(prop.get("label", "")), "data": prop}
\tfor s_raw in poster_list:
\t\tvar spot: Dictionary = s_raw
\t\tif GameState.is_poster_posted(str(spot.get("id", ""))):
\t\t\tcontinue
\t\tvar sr := Rect2(float(spot.get("x", 0)), float(spot.get("y", 0)), float(spot.get("w", 44)), float(spot.get("h", 28)))
\t\tvar sd: float = ppos.distance_to(sr.position + sr.size * 0.5)
\t\tif sd < best_d:
\t\t\tbest_d = sd
\t\t\tbest = {"type": "poster", "label": "Dán truyền đơn: " + str(spot.get("label", "")), "data": spot}
\treturn best

func trigger_nearby() -> void:
\tif input_blocked or pasting_active or nearby_target.is_empty():
\t\treturn
\tvar t_type: String = str(nearby_target.get("type", ""))
\tvar d_raw: Variant = nearby_target.get("data", {})
\tvar d: Dictionary = d_raw if d_raw is Dictionary else {}
\tif t_type == "poster":
\t\tif not GameState.has_flag("tookLeafletsCh1"):
\t\t\tSoundEngine.play_sfx("door_locked")
\t\t\tGameState.toast_requested.emit("Bạn chưa có xấp truyền đơn.")
\t\t\treturn
\t\tif GameState.leaflets_remaining <= 0:
\t\t\tSoundEngine.play_sfx("door_locked")
\t\t\tGameState.toast_requested.emit("Bạn đã hết truyền đơn! Tìm thêm ở Hòm giấy trong Ngõ chợ phía Đông.")
\t\t\treturn
\t\tpasting_active = true
\t\tpasting_spot = d
\t\tpasting_elapsed = 0.0
\t\t_paste_sfx_accum = 0.0
\t\tpasting_duration = float(d.get("pasteDurationMs", 1200)) / 1000.0
\t\tvar surf: String = str(d.get("surface", "brick"))
\t\tpasting_label_text = "Tường rêu trơn — đang miết kỹ..." if surf == "moss" else ("Vách vôi rộp — đang dán nhẹ tay..." if surf == "plaster" else ("Đang dán tại %s..." % str(d.get("label", ""))))
\t\tSoundEngine.play_sfx("paste_brush")
\t\t_on_noise_alert(player.global_position)
\t\tset_input_blocked(true)
\t\treturn

\tvar kind: String = str(d.get("kind", ""))
\tif kind == "distract":
\t\tif _distract_cooldown > 0.0:
\t\t\tGameState.toast_requested.emit("Đợi một chút trước khi gõ lại vật gây tiếng động.")
\t\t\treturn
\t\t_distract_cooldown = 2.2
\t\tvar dc := Vector2(float(d.get("x", 0.0)) + float(d.get("w", 32.0)) * 0.5, float(d.get("y", 0.0)) + float(d.get("h", 32.0)) * 0.5)
\t\tvar drad: float = float(d.get("distractRadius", 440.0))
\t\tSoundEngine.play_sfx("distract_clatter")
\t\t_noise_ripple = {"x": dc.x, "y": dc.y, "age": 0.0, "duration": 1.5, "max_r": minf(280.0, drad * 0.62)}
\t\tvar near_g: Node2D = null
\t\tvar near_d: float = drad
\t\tfor g in guard_nodes:
\t\t\tif is_instance_valid(g):
\t\t\t\tvar gd: float = g.position.distance_to(dc)
\t\t\t\tif gd <= near_d:
\t\t\t\t\tnear_d = gd
\t\t\t\t\tnear_g = g
\t\tif near_g != null:
\t\t\tnear_g.alert_to(dc)
\t\tGameState.toast_requested.emit("Keng! Tiếng động từ \\"%s\\" đã đánh lạc hướng lính tuần!" % str(d.get("label", "")))
\t\treturn
\tif kind == "secret_door":
\t\tif not GameState.has_flag("sideQuest_CipherSolved"):
\t\t\tSoundEngine.play_sfx("door_locked")
\t\t\tGameState.toast_requested.emit(str(d.get("lockedMessage", "Cánh cửa mật đang khóa chặt. Cần giải mật thư ở quán trà!")))
\t\t\treturn
\t\tvar seid: String = str(d.get("encounterId", ""))
\t\tif seid != "" and GameState.encounters.has(seid):
\t\t\tencounter_triggered.emit(seid)
\t\treturn
\tif kind == "door":
\t\tif GameState.is_door_locked(d):
\t\t\tSoundEngine.play_sfx("door_locked")
\t\t\tGameState.toast_requested.emit(str(d.get("lockedMessage", "Lối đi này đang tạm khóa.")))
\t\t\treturn
\t\tvar target: String = str(d.get("targetRoom", ""))
\t\tif target == "" or GameState.get_room(target).is_empty():
\t\t\treturn
\t\tSoundEngine.play_sfx("door_open")
\t\tvar sx: float = float(d.get("spawnX", 160))
\t\tvar sy: float = float(d.get("spawnY", 160))
\t\tdoor_triggered.emit(target, Vector2(sx, sy))
\telse:
\t\tvar eid: String = str(d.get("encounterId", ""))
\t\tif eid != "" and GameState.encounters.has(eid):
\t\t\tencounter_triggered.emit(eid)

func _door_arrow(pr: Dictionary, rw: float, rh: float) -> String:
\tvar py: float = float(pr.get("y", 0))
\tvar px: float = float(pr.get("x", 0))
\tvar pw: float = float(pr.get("w", 40))
\tvar ph: float = float(pr.get("h", 40))
\tif py <= 72.0: return "↑"
\tif py + ph >= rh - 72.0: return "↓"
\tif px <= 72.0: return "←"
\tif px + pw >= rw - 72.0: return "→"
\treturn "←" if str(pr.get("doorRole", "")) == "back" else "→"

func _draw_radial_glow(center: Vector2, radius: float, inner_col: Color, rings: int = 12) -> void:
\tfor i in range(rings, 0, -1):
\t\tvar t: float = float(i) / float(rings)
\t\tdraw_circle(center, radius * t, Color(inner_col.r, inner_col.g, inner_col.b, inner_col.a * (1.0 - t) / float(rings) * 3.2))

func _get_world_vis_rect(pad: float = 160.0) -> Rect2:
\tvar vp: Viewport = get_viewport()
\tif vp == null:
\t\treturn Rect2(-1000.0, -1000.0, 9999.0, 9999.0)
\tvar vp_sz: Vector2 = vp.get_visible_rect().size
\tvar inv_xform: Transform2D = vp.get_canvas_transform().affine_inverse()
\tvar tl: Vector2 = inv_xform * Vector2.ZERO
\tvar br: Vector2 = inv_xform * vp_sz
\tvar min_p := Vector2(minf(tl.x, br.x), minf(tl.y, br.y))
\tvar max_p := Vector2(maxf(tl.x, br.x), maxf(tl.y, br.y))
\treturn Rect2(min_p, max_p - min_p).grow(pad)

func _draw_scenery(is_night: bool, vis_rect: Rect2) -> void:
\tvar font: Font = ThemeDB.fallback_font
\tfor item_raw in room_data.get("scenery", []):
\t\tvar item: Dictionary = item_raw
\t\tvar x: float = float(item.get("x", 0))
\t\tvar y: float = float(item.get("y", 0))
\t\tvar w: float = float(item.get("w", 40))
\t\tvar h: float = float(item.get("h", 40))
\t\tif not Rect2(x, y, w, h).grow(96.0).intersects(vis_rect):
\t\t\tcontinue
\t\tvar cx: float = x + w * 0.5
\t\tvar cy: float = y + h * 0.5
\t\tvar sk: String = str(item.get("kind", "house"))
\t\tvar lit: bool = bool(item.get("lit", false))

\t\tif sk == "house":
\t\t\tdraw_rect(Rect2(x + 4, y + 4, w - 8, h - 14), Color(0.180, 0.137, 0.114, 1.0) if is_night else Color(0.298, 0.212, 0.161, 1.0), true)
\t\t\tvar tile_c := Color(0.510, 0.384, 0.298, 0.25) if is_night else Color(0.667, 0.463, 0.337, 0.32)
\t\t\tvar ry: float = y + 12.0
\t\t\twhile ry < y + h - 16.0:
\t\t\t\tdraw_line(Vector2(x + 6, ry), Vector2(x + w - 6, ry), tile_c, 1.0)
\t\t\t\try += 10.0
\t\t\tdraw_line(Vector2(x + 12, y + h * 0.42), Vector2(x + w - 12, y + h * 0.42), Color(0.361, 0.294, 0.243, 1.0) if is_night else Color(0.588, 0.467, 0.361, 1.0), 2.0)
\t\t\tvar win_y: float = y + h - 14.0
\t\t\tvar win_cnt: int = 3 if w >= 180.0 else 2
\t\t\tvar step_x: float = w / float(win_cnt + 1)
\t\t\tfor i in range(1, win_cnt + 1):
\t\t\t\tvar wx: float = x + step_x * float(i) - 7.0
\t\t\t\tif i == int(ceil(float(win_cnt) / 2.0)):
\t\t\t\t\tdraw_rect(Rect2(wx - 2, win_y - 2, 18, 16), Color(0.231, 0.157, 0.106, 1.0), true)
\t\t\t\t\tdraw_rect(Rect2(wx - 2, win_y - 2, 18, 16), Color(0.490, 0.388, 0.290, 1.0), false, 1.0)
\t\t\t\telse:
\t\t\t\t\tvar wc := (Color(0.831, 0.608, 0.259, 0.52) if is_night else Color(0.910, 0.773, 0.278, 0.45)) if lit else Color(0.090, 0.075, 0.063, 1.0)
\t\t\t\t\tdraw_rect(Rect2(wx, win_y, 14, 9), wc, true)
\t\t\t\t\tdraw_rect(Rect2(wx, win_y, 14, 9), Color(0.431, 0.353, 0.275, 1.0), false, 1.0)
\t\telif sk == "stall":
\t\t\tdraw_rect(Rect2(x + 4, y + 4, w - 8, h - 8), Color(0.294, 0.227, 0.165, 1.0), true)
\t\t\tvar stripes: int = maxi(4, int(w / 24.0))
\t\t\tvar sw: float = (w - 8.0) / float(stripes)
\t\t\tfor s in range(stripes):
\t\t\t\tvar sc := Color(0.722, 0.145, 0.118, 0.55) if (s % 2 == 0) else Color(0.918, 0.886, 0.816, 0.25)
\t\t\t\tdraw_rect(Rect2(x + 4.0 + float(s) * sw, y + 4.0, sw, 18.0), sc, true)
\t\t\tdraw_rect(Rect2(x + 4, y + 4, w - 8, h - 8), Color(0.478, 0.388, 0.290, 1.0), false, 1.0)
\t\telif sk == "crates":
\t\t\tdraw_rect(Rect2(x, y + 4, w * 0.56, h - 6), Color(0.306, 0.231, 0.157, 1.0), true)
\t\t\tdraw_rect(Rect2(x, y + 4, w * 0.56, h - 6), Color(0.522, 0.420, 0.306, 1.0), false, 1.0)
\t\t\tdraw_rect(Rect2(x + w * 0.48, y, w * 0.48, h - 10), Color(0.380, 0.290, 0.204, 1.0), true)
\t\t\tdraw_rect(Rect2(x + w * 0.48, y, w * 0.48, h - 10), Color(0.522, 0.420, 0.306, 1.0), false, 1.0)
\t\telif sk == "poor":
\t\t\tvar shiver: float = sin(pulse_time * 24.0 + x) * 1.1
\t\t\tdraw_set_transform(Vector2(cx, cy + 9.0), 0.0, Vector2(1.0, 0.46))
\t\t\tdraw_circle(Vector2.ZERO, 13.0, Color(0.0, 0.0, 0.0, 0.42))
\t\t\tdraw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
\t\t\tdraw_rect(Rect2(cx - 14.0, cy - 2.0, 28.0, 12.0), Color(0.247, 0.216, 0.176, 1.0), true)
\t\t\tdraw_set_transform(Vector2(cx + shiver, cy + 1.0), -0.15, Vector2(1.0, 0.78))
\t\t\tdraw_circle(Vector2.ZERO, 9.0, Color(0.329, 0.294, 0.251, 1.0))
\t\t\tdraw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
\t\t\tdraw_circle(Vector2(cx - 5.0 + shiver, cy - 4.0), 4.5, Color(0.812, 0.765, 0.690, 1.0))
\t\t\tdraw_arc(Vector2(cx + 12.0, cy + 5.0), 3.0, 0.0, TAU, 12, Color(0.502, 0.455, 0.396, 1.0), 1.0)
\t\telif sk == "tree":
\t\t\tdraw_set_transform(Vector2(cx + 4.0, cy + 8.0), 0.0, Vector2(1.0, 0.72))
\t\t\tdraw_circle(Vector2.ZERO, w * 0.45, Color(0.0, 0.0, 0.0, 0.35))
\t\t\tdraw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
\t\t\tdraw_circle(Vector2(cx, cy), w * 0.44, Color(0.118, 0.173, 0.106, 1.0) if is_night else Color(0.192, 0.302, 0.165, 1.0))
\t\t\tdraw_circle(Vector2(cx - 4.0, cy - 4.0), w * 0.28, Color(0.169, 0.243, 0.149, 1.0) if is_night else Color(0.271, 0.420, 0.227, 1.0))
\t\t\tdraw_arc(Vector2(cx, cy), w * 0.44, 0.0, TAU, 24, Color(0.239, 0.322, 0.216, 1.0) if is_night else Color(0.396, 0.561, 0.337, 1.0), 1.0)
\t\telif sk == "pole":
\t\t\tdraw_circle(Vector2(cx, cy), 5.0, Color(0.322, 0.267, 0.212, 1.0))
\t\t\tdraw_line(Vector2(cx - 9.0, cy), Vector2(cx + 9.0, cy), Color(0.620, 0.576, 0.510, 1.0), 1.5)
\t\telif sk == "lamp":
\t\t\tif lit:
\t\t\t\tvar flick: float = 0.9 + sin(pulse_time * 6.0 + x) * 0.1
\t\t\t\t_draw_radial_glow(Vector2(cx, cy), 58.0 * flick, Color(0.910, 0.686, 0.282, 0.34), 10)
\t\t\tdraw_circle(Vector2(cx, cy), 5.0, Color(0.169, 0.145, 0.122, 1.0))
\t\t\tdraw_circle(Vector2(cx, cy), 2.5, Color(0.910, 0.773, 0.278, 1.0) if lit else Color(0.333, 0.306, 0.271, 1.0))
\t\telif sk == "rickshaw":
\t\t\tdraw_rect(Rect2(x + 10, y + 4, w - 14, h - 8), Color(0.231, 0.184, 0.137, 1.0), true)
\t\t\tdraw_rect(Rect2(x + 10, y + 4, w - 14, h - 8), Color(0.549, 0.478, 0.392, 1.0), false, 1.5)
\t\t\tdraw_arc(Vector2(x + w - 10.0, y + 2.0), 4.0, 0.0, TAU, 12, Color(0.722, 0.659, 0.565, 1.0), 1.2)
\t\t\tdraw_arc(Vector2(x + w - 10.0, y + h - 2.0), 4.0, 0.0, TAU, 12, Color(0.722, 0.659, 0.565, 1.0), 1.2)
\t\t\tdraw_line(Vector2(x + 10.0, y + 7.0), Vector2(x, y + 7.0), Color(0.722, 0.659, 0.565, 1.0), 1.2)
\t\t\tdraw_line(Vector2(x + 10.0, y + h - 7.0), Vector2(x, y + h - 7.0), Color(0.722, 0.659, 0.565, 1.0), 1.2)
\t\telif sk == "banner":
\t\t\tdraw_rect(Rect2(x, y, w, h), Color(0.722, 0.145, 0.118, 1.0), true)
\t\t\tdraw_rect(Rect2(x, y, w, h), Color(0.910, 0.773, 0.278, 1.0), false, 1.5)
\t\t\tvar blbl: String = str(item.get("label", ""))
\t\t\tif blbl != "":
\t\t\t\tdraw_string(font, Vector2(x, cy + 3.0), blbl, HORIZONTAL_ALIGNMENT_CENTER, w, 9, Color(0.918, 0.886, 0.816, 1.0))
\t\telif sk == "crowd_cluster":
\t\t\tvar cols: int = maxi(3, int(w / 22.0))
\t\t\tvar rows: int = maxi(2, int(h / 20.0))
\t\t\tfor r_i in range(rows):
\t\t\t\tfor c_i in range(cols):
\t\t\t\t\tvar px: float = x + 12.0 + float(c_i) * 22.0 + float((r_i % 2) * 8)
\t\t\t\t\tvar py: float = y + 10.0 + float(r_i) * 18.0
\t\t\t\t\tdraw_circle(Vector2(px, py + 7.0), 4.2, Color(0.0, 0.0, 0.0, 0.30))
\t\t\t\t\tdraw_circle(Vector2(px, py), 5.5, Color(0.722, 0.145, 0.118, 1.0) if ((c_i + r_i) % 3 == 0) else Color(0.620, 0.576, 0.510, 1.0))
\t\telif sk == "river":
\t\t\tdraw_rect(Rect2(x, y, w, h), Color(0.086, 0.153, 0.180, 1.0) if is_night else Color(0.118, 0.275, 0.322, 1.0), true)
\t\t\tdraw_rect(Rect2(x + 4, y + 4, maxf(0.0, w - 8), maxf(0.0, h - 8)), Color(0.110, 0.196, 0.231, 1.0) if is_night else Color(0.157, 0.353, 0.408, 1.0), true)
\t\t\tvar wc := Color(0.510, 0.725, 0.784, 0.22) if is_night else Color(0.792, 0.910, 0.933, 0.34)
\t\t\tvar wry: float = y + 16.0
\t\t\twhile wry < y + h - 10.0:
\t\t\t\tvar ws: float = sin(pulse_time * 1.8 + wry * 0.1) * 14.0
\t\t\t\tvar wrx: float = x + 18.0
\t\t\t\twhile wrx < x + w - 30.0:
\t\t\t\t\tdraw_line(Vector2(wrx + ws, wry), Vector2(wrx + ws + 14.0, wry - 3.0), wc, 1.5)
\t\t\t\t\tdraw_line(Vector2(wrx + ws + 14.0, wry - 3.0), Vector2(wrx + ws + 28.0, wry), wc, 1.5)
\t\t\t\t\twrx += 64.0
\t\t\t\twry += 22.0
\t\t\tvar lotus_c := Color(0.122, 0.227, 0.149, 1.0) if is_night else Color(0.208, 0.400, 0.235, 1.0)
\t\t\tvar lx: float = x + 28.0
\t\t\twhile lx < x + w - 24.0:
\t\t\t\tdraw_circle(Vector2(lx, y + minf(20.0, h * 0.35)), 7.0, lotus_c)
\t\t\t\tlx += 88.0
\t\t\tdraw_rect(Rect2(x + 1, y + 1, w - 2, h - 2), Color(0.306, 0.290, 0.259, 1.0) if is_night else Color(0.541, 0.494, 0.431, 1.0), false, 3.0)
\t\telif sk == "forest":
\t\t\tdraw_rect(Rect2(x, y, w, h), Color(0.078, 0.122, 0.075, 1.0) if is_night else Color(0.129, 0.220, 0.118, 1.0), true)
\t\t\tvar fy: float = y + 16.0
\t\t\twhile fy <= y + h - 12.0:
\t\t\t\tvar fx: float = x + 16.0
\t\t\t\twhile fx <= x + w - 12.0:
\t\t\t\t\tvar jit: float = sin(fx * 0.37 + fy * 0.53) * 5.0
\t\t\t\t\tvar rr: float = 18.0 + float((int(round(fx + fy)) % 7) - 2)
\t\t\t\t\tdraw_circle(Vector2(fx + jit, fy - jit * 0.5), rr, Color(0.106, 0.169, 0.094, 1.0) if is_night else Color(0.169, 0.290, 0.149, 1.0))
\t\t\t\t\tdraw_circle(Vector2(fx + jit - 4.0, fy - jit * 0.5 - 4.0), rr * 0.58, Color(0.149, 0.239, 0.133, 1.0) if is_night else Color(0.243, 0.408, 0.208, 1.0))
\t\t\t\t\tfx += 30.0
\t\t\t\tfy += 30.0
\t\t\tdraw_rect(Rect2(x, y, w, h), Color(0.184, 0.275, 0.165, 1.0) if is_night else Color(0.306, 0.459, 0.263, 1.0), false, 1.5)
\t\telif sk == "chalk_clue":
\t\t\tvar sy: float = y + h * 0.5
\t\t\tvar sx: float = x + 8.0
\t\t\tfor ox in [0.0, 14.0, 28.0]:
\t\t\t\tdraw_circle(Vector2(sx + ox, sy), 3.2, Color(0.918, 0.886, 0.816, 0.72))
\t\t\tfor ox in [48.0, 55.0]:
\t\t\t\tdraw_circle(Vector2(sx + ox, sy), 2.3, Color(0.918, 0.886, 0.816, 0.72))
\t\t\tdraw_rect(Rect2(sx + 66.0, sy - 1.0, 10.0, 2.0), Color(0.831, 0.608, 0.259, 0.65), true)
\t\t\tdraw_circle(Vector2(sx + 84.0, sy), 2.8, Color(0.918, 0.886, 0.816, 0.78))

func _draw_architecture() -> void:
\tvar hint: String = str(room_data.get("decorHint", ""))
\tif hint == "gac_tro":
\t\t_draw_radial_glow(Vector2(666, 224), 290.0, Color(0.831, 0.608, 0.259, 0.34), 14)
\t\tdraw_rect(Rect2(112, 100, 160, 108), Color(0.231, 0.188, 0.133, 1.0), true)
\t\tfor bx in range(124, 268, 16):
\t\t\tdraw_line(Vector2(bx, 100), Vector2(bx, 208), Color(0.420, 0.341, 0.239, 1.0), 1.5)
\t\tdraw_rect(Rect2(380, 48, 176, 60), Color(0.259, 0.200, 0.149, 1.0), true)
\t\tdraw_rect(Rect2(380, 48, 176, 60), Color(0.486, 0.384, 0.271, 1.0), false, 1.5)
\t\tdraw_rect(Rect2(580, 104, 196, 104), Color(0.325, 0.251, 0.165, 1.0), true)
\t\tdraw_rect(Rect2(580, 104, 196, 104), Color(0.722, 0.584, 0.345, 1.0), false, 2.0)
\t\tdraw_rect(Rect2(116, 352, 156, 124), Color(0.271, 0.208, 0.157, 1.0), true)
\t\tdraw_rect(Rect2(116, 352, 156, 124), Color(0.494, 0.392, 0.275, 1.0), false, 1.5)
\t\tvar ember: float = 0.55 + sin(pulse_time * 6.0) * 0.2
\t\tdraw_circle(Vector2(666, 224), 6.0, Color(0.831, 0.608, 0.259, ember))
\telif hint == "pho_ngay":
\t\tvar posted_raw: Variant = GameState.flags.get("postedWalls", [])
\t\tvar posted_cnt: int = maxi(1, posted_raw.size() if posted_raw is Array else 0)
\t\tvar coords: Array = [Vector2(460, 292), Vector2(860, 292), Vector2(1180, 292), Vector2(1520, 292), Vector2(1840, 292), Vector2(640, 544)]
\t\tfor i in range(mini(posted_cnt, coords.size())):
\t\t\tvar pt: Vector2 = coords[i]
\t\t\tdraw_rect(Rect2(pt.x, pt.y, 18, 22), Color(0.918, 0.886, 0.816, 1.0), true)
\t\t\tdraw_rect(Rect2(pt.x + 2, pt.y + 3, 14, 6), Color(0.722, 0.145, 0.118, 1.0), true)
\telif hint == "xuong_may":
\t\t_draw_radial_glow(Vector2(864, 168), 320.0, Color(0.863, 0.306, 0.125, 0.44), 14)
\t\tdraw_rect(Rect2(740, 120, 248, 96), Color(0.200, 0.161, 0.141, 1.0), true)
\t\tvar fp: float = 0.72 + sin(pulse_time * 8.0) * 0.22
\t\tdraw_rect(Rect2(796, 152, 136, 42), Color(0.910, 0.361, 0.141, fp), true)
\t\tdraw_rect(Rect2(740, 120, 248, 96), Color(0.788, 0.608, 0.282, 1.0), false, 2.0)
\t\tdraw_rect(Rect2(248, 312, 216, 92), Color(0.294, 0.322, 0.353, 1.0), true)
\t\tdraw_rect(Rect2(248, 312, 216, 92), Color(0.620, 0.655, 0.690, 1.0), false, 1.5)
\t\tdraw_arc(Vector2(308, 358), 16.0, 0.0, TAU, 20, Color(0.620, 0.655, 0.690, 1.0), 1.5)
\t\tdraw_arc(Vector2(404, 358), 16.0, 0.0, TAU, 20, Color(0.620, 0.655, 0.690, 1.0), 1.5)
\t\tdraw_rect(Rect2(1168, 344, 240, 120), Color(0.239, 0.259, 0.286, 1.0), true)
\t\tdraw_rect(Rect2(1168, 344, 240, 120), Color(0.561, 0.604, 0.651, 1.0), false, 1.5)
\telif hint == "cho_hom":
\t\tvar bolts: Array[Color] = [Color(0.722, 0.145, 0.118, 1.0), Color(0.165, 0.302, 0.412, 1.0), Color(0.918, 0.886, 0.816, 1.0), Color(0.831, 0.608, 0.259, 1.0)]
\t\tfor s in [Rect2(380, 96, 240, 320), Rect2(960, 96, 240, 320), Rect2(1520, 96, 320, 320)]:
\t\t\tdraw_rect(s, Color(0.353, 0.275, 0.196, 1.0), true)
\t\t\tdraw_rect(s, Color(0.620, 0.490, 0.341, 1.0), false, 2.0)
\t\t\tvar n_cols: int = int((s.size.x - 32.0) / 52.0)
\t\t\tfor r_i in range(4):
\t\t\t\tfor c_i in range(n_cols):
\t\t\t\t\tdraw_rect(Rect2(s.position.x + 20.0 + float(c_i) * 52.0, s.position.y + 24.0 + float(r_i) * 72.0, 36.0, 48.0), bolts[(r_i + c_i) % 4], true)
\telif hint == "truong_hoc":
\t\tdraw_rect(Rect2(380, 148, 320, 20), Color(0.114, 0.200, 0.149, 1.0), true)
\t\tdraw_rect(Rect2(380, 148, 320, 20), Color(0.549, 0.427, 0.275, 1.0), false, 2.0)
\t\tfor dp in [Vector2(220, 240), Vector2(220, 344), Vector2(880, 240), Vector2(880, 344)]:
\t\t\tdraw_rect(Rect2(dp.x, dp.y, 200, 44), Color(0.431, 0.322, 0.200, 1.0), true)
\t\t\tdraw_rect(Rect2(dp.x, dp.y, 200, 44), Color(0.651, 0.514, 0.345, 1.0), false, 1.5)
\t\tdraw_circle(Vector2(650, 314), 24.0, Color(0.451, 0.408, 0.353, 1.0))
\t\tdraw_arc(Vector2(650, 314), 24.0, 0.0, TAU, 28, Color(0.831, 0.608, 0.259, 1.0), 2.0)
\telif hint == "rap_hat":
\t\tdraw_rect(Rect2(372, 52, 600, 80), Color(0.294, 0.082, 0.075, 1.0), true)
\t\tdraw_rect(Rect2(372, 52, 600, 80), Color(0.831, 0.608, 0.259, 1.0), false, 2.0)
\t\tfor rr in [Rect2(180, 272, 224, 44), Rect2(560, 272, 224, 44), Rect2(940, 272, 224, 44), Rect2(260, 420, 184, 44), Rect2(900, 420, 184, 44)]:
\t\t\tdraw_rect(rr, Color(0.290, 0.208, 0.157, 1.0), true)
\t\t\tdraw_rect(rr, Color(0.478, 0.357, 0.251, 1.0), false, 1.5)
\telif hint == "dem_19_8":
\t\tfor lx in [180.0, 420.0, 680.0, 960.0, 1220.0, 1460.0]:
\t\t\tvar sway: float = sin(pulse_time * 2.5 + lx) * 2.0
\t\t\t_draw_radial_glow(Vector2(lx, 128.0), 140.0, Color(0.839, 0.204, 0.165, 0.36), 10)
\t\t\tdraw_circle(Vector2(lx + sway, 120.0), 12.0, Color(0.839, 0.204, 0.165, 1.0))
\t\t\tdraw_rect(Rect2(lx + sway - 4.0, 130.0, 8.0, 5.0), Color(0.910, 0.773, 0.278, 1.0), true)
\telif hint == "ba_dinh":
\t\tdraw_rect(Rect2(860, 56, 584, 140), Color(0.290, 0.227, 0.157, 1.0), true)
\t\tdraw_rect(Rect2(860, 56, 584, 140), Color(0.831, 0.608, 0.259, 1.0), false, 3.0)
\t\tdraw_rect(Rect2(1110, 84, 84, 54), Color(0.722, 0.145, 0.118, 1.0), true)
\t\tdraw_circle(Vector2(1152, 111), 10.0, Color(0.910, 0.773, 0.278, 1.0))
\t\tfor r_i in range(4):
\t\t\tfor c_i in range(7):
\t\t\t\tdraw_circle(Vector2(430.0 + float(c_i) * 24.0, 370.0 + float(r_i) * 26.0), 6.0, Color(0.918, 0.886, 0.816, 0.16))
\t\t\t\tdraw_circle(Vector2(1690.0 + float(c_i) * 24.0, 370.0 + float(r_i) * 26.0), 6.0, Color(0.918, 0.886, 0.816, 0.16))
\t\tvar pr: float = 62.0 + sin(pulse_time * 3.5) * 8.0
\t\tdraw_arc(Vector2(1152, 520), pr, 0.0, TAU, 40, Color(0.910, 0.773, 0.278, 0.72), 2.5)
\telif hint == "nha_hat_lon":
\t\tdraw_rect(Rect2(932, 404, 344, 68), Color(0.325, 0.255, 0.173, 1.0), true)
\t\tdraw_rect(Rect2(932, 404, 344, 68), Color(0.910, 0.773, 0.278, 1.0), false, 2.0)
\telif hint == "bao_an_binh":
\t\tdraw_rect(Rect2(1032, 360, 144, 112), Color(0.235, 0.259, 0.220, 1.0), true)
\t\tdraw_rect(Rect2(1032, 360, 144, 112), Color(0.788, 0.608, 0.282, 1.0), false, 2.0)
\t\tdraw_rect(Rect2(1068, 384, 72, 64), Color(0.310, 0.341, 0.290, 1.0), true)
\t\tdraw_rect(Rect2(994, 410, 74, 12), Color(0.145, 0.161, 0.137, 1.0), true)
\telif hint == "phu_kham_sai":
\t\tdraw_circle(Vector2(1206, 426), 36.0, Color(0.451, 0.408, 0.353, 1.0))
\t\tdraw_arc(Vector2(1206, 426), 36.0, 0.0, TAU, 32, Color(0.910, 0.773, 0.278, 1.0), 2.5)

func _draw() -> void:
\tif room_data.is_empty():
\t\treturn
\tvar rw: float = float(room_data.get("width", 1280))
\tvar rh: float = float(room_data.get("height", 720))
\tvar mode: String = str(room_data.get("lightingMode", "tunnel"))
\tvar is_night: bool = bool(room_data.get("isNight", true))
\tvar vis_rect: Rect2 = _get_world_vis_rect(180.0)

\t# 1. Clear Day vs Night floor palette contrast
\tvar bg_col := Color(0.071, 0.063, 0.055, 1.0)
\tmatch mode:
\t\t"lantern": bg_col = Color(0.114, 0.094, 0.075, 1.0)
\t\t"dusk": bg_col = Color(0.310, 0.259, 0.208, 1.0)
\t\t"day": bg_col = Color(0.431, 0.369, 0.286, 1.0)
\t\t"sunlit": bg_col = Color(0.549, 0.471, 0.337, 1.0)
\tdraw_rect(Rect2(0, 0, rw, rh), bg_col, true)

\tvar grid_c := Color(0.918, 0.886, 0.816, 0.06) if is_night else Color(0.918, 0.886, 0.816, 0.09)
\tvar min_gx: float = maxf(40.0, floor(vis_rect.position.x / 48.0) * 48.0 + 40.0)
\tvar max_gx: float = minf(rw, vis_rect.end.x)
\tvar gx: float = min_gx
\twhile gx < max_gx:
\t\tdraw_line(Vector2(gx, maxf(0.0, vis_rect.position.y)), Vector2(gx, minf(rh, vis_rect.end.y)), grid_c, 1.0)
\t\tgx += 48.0
\tvar min_gy: float = maxf(40.0, floor(vis_rect.position.y / 48.0) * 48.0 + 40.0)
\tvar max_gy: float = minf(rh, vis_rect.end.y)
\tvar gy: float = min_gy
\twhile gy < max_gy:
\t\tdraw_line(Vector2(maxf(0.0, vis_rect.position.x), gy), Vector2(minf(rw, vis_rect.end.x), gy), grid_c, 1.0)
\t\tgy += 48.0

\t# 2. Walls (crisp Web palette with viewport culling)
\tvar wall_fill := Color(0.141, 0.125, 0.106, 1.0) if is_night else Color(0.196, 0.173, 0.141, 1.0)
\tvar wall_edge := Color(0.416, 0.373, 0.322, 1.0)
\tfor r in wall_rects:
\t\tif not r.intersects(vis_rect):
\t\t\tcontinue
\t\tdraw_rect(r, wall_fill, true)
\t\tdraw_rect(r, wall_edge, false, 2.0)

\t# 3. Animated procedural scenery & landmark room architecture
\t_draw_scenery(is_night, vis_rect)
\t_draw_architecture()

\t# Sunlit radial glow for Ba Đình
\tif mode == "sunlit":
\t\t_draw_radial_glow(Vector2(rw * 0.5, 110.0), rw * 0.65, Color(0.831, 0.608, 0.259, 0.25), 14)

\t# 4. Shadows / Hide zones + chum water jars
\tfor i in range(shadow_rects.size()):
\t\tvar r: Rect2 = shadow_rects[i]
\t\tif not r.intersects(vis_rect):
\t\t\tcontinue
\t\tdraw_rect(r, Color(0.016, 0.016, 0.020, 0.72), true)
\t\tvar dc := Color(0.620, 0.576, 0.510, 0.32)
\t\tdraw_dashed_line(r.position, Vector2(r.end.x, r.position.y), dc, 1.0, 4.0)
\t\tdraw_dashed_line(Vector2(r.end.x, r.position.y), r.end, dc, 1.0, 4.0)
\t\tdraw_dashed_line(r.end, Vector2(r.position.x, r.end.y), dc, 1.0, 4.0)
\t\tdraw_dashed_line(Vector2(r.position.x, r.end.y), r.position, dc, 1.0, 4.0)
\t\tif shadow_kinds[i] == "chum":
\t\t\tdraw_circle(r.get_center(), 16.0, Color(0.290, 0.227, 0.173, 1.0))
\t\t\tdraw_arc(r.get_center(), 16.0, 0.0, TAU, 20, Color(0.620, 0.576, 0.510, 1.0), 1.2)

\t# 4b. Strategic ambush zones (reduced sight radius inside high-tension alleys)
\tfor az in ambush_rects:
\t\tif not az.intersects(vis_rect):
\t\t\tcontinue
\t\tdraw_rect(az, Color(0.722, 0.145, 0.118, 0.08), true)
\t\tvar az_c := Color(0.831, 0.608, 0.259, 0.36)
\t\tdraw_dashed_line(az.position, Vector2(az.end.x, az.position.y), az_c, 1.2, 5.0)
\t\tdraw_dashed_line(Vector2(az.end.x, az.position.y), az.end, az_c, 1.2, 5.0)
\t\tdraw_dashed_line(az.end, Vector2(az.position.x, az.end.y), az_c, 1.2, 5.0)
\t\tdraw_dashed_line(Vector2(az.position.x, az.end.y), az.position, az_c, 1.2, 5.0)

\t# 5. Hazards (puddles / gravel / creaky planks)
\tfor hz_raw in hazard_list:
\t\tvar hz: Dictionary = hz_raw
\t\tvar hc := Vector2(float(hz.get("x", 0)), float(hz.get("y", 0)))
\t\tvar hr: float = float(hz.get("r", 22))
\t\tif not Rect2(hc.x - hr, hc.y - hr, hr * 2.0, hr * 2.0).intersects(vis_rect):
\t\t\tcontinue
\t\tvar hk: String = str(hz.get("kind", "puddle"))
\t\tif hk == "puddle":
\t\t\tdraw_set_transform(hc, 0.0, Vector2(1.0, 0.65))
\t\t\tdraw_circle(Vector2.ZERO, hr, Color(0.431, 0.549, 0.608, 0.34))
\t\t\tdraw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
\t\telif hk == "gravel":
\t\t\tfor k in range(6):
\t\t\t\tdraw_rect(Rect2(hc.x - 10.0 + float((k * 7) % 20), hc.y - 6.0 + float((k * 5) % 12), 3.0, 3.0), Color(0.667, 0.608, 0.510, 0.45), true)
\t\telse:
\t\t\tdraw_rect(Rect2(hc.x - 16.0, hc.y - 8.0, 32.0, 14.0), Color(0.169, 0.149, 0.133, 1.0), true)

\t# 6. Flush wall-mounted poster strips (vertical vs horizontal parity)
\tfor s_raw in poster_list:
\t\tvar sp: Dictionary = s_raw
\t\tvar sr := Rect2(float(sp.get("x", 0)), float(sp.get("y", 0)), float(sp.get("w", 44)), float(sp.get("h", 28)))
\t\tif not sr.intersects(vis_rect):
\t\t\tcontinue
\t\tvar is_done: bool = GameState.is_poster_posted(str(sp.get("id", "")))
\t\tvar surf: String = str(sp.get("surface", "brick"))
\t\tvar vertical: bool = sr.size.y > sr.size.x
\t\tif is_done:
\t\t\tvar inner := Rect2(sr.position.x + 2.0, sr.position.y + 2.0, maxf(4.0, sr.size.x - 4.0), maxf(4.0, sr.size.y - 4.0))
\t\t\tdraw_rect(inner, Color(0.918, 0.886, 0.816, 1.0), true)
\t\t\tdraw_rect(inner, Color(0.722, 0.145, 0.118, 1.0), false, 1.2)
\t\t\tif vertical:
\t\t\t\tdraw_rect(Rect2(sr.position.x + 5.0, sr.position.y + 8.0, maxf(2.0, sr.size.x - 10.0), 6.0), Color(0.722, 0.145, 0.118, 1.0), true)
\t\t\t\tdraw_rect(Rect2(sr.position.x + 5.0, sr.position.y + 18.0, maxf(2.0, sr.size.x - 10.0), 3.0), Color(0.722, 0.145, 0.118, 1.0), true)
\t\t\telse:
\t\t\t\tdraw_rect(Rect2(sr.position.x + 7.0, sr.position.y + 5.0, maxf(2.0, sr.size.x - 14.0), 4.0), Color(0.722, 0.145, 0.118, 1.0), true)
\t\t\t\tdraw_rect(Rect2(sr.position.x + 10.0, sr.position.y + 11.0, maxf(2.0, sr.size.x - 20.0), 2.0), Color(0.722, 0.145, 0.118, 1.0), true)
\t\telse:
\t\t\tvar pp_a: float = 0.55 + sin(pulse_time * 3.4) * 0.25
\t\t\tvar p_fill := Color(0.267, 0.337, 0.243, 0.78) if surf == "moss" else Color(0.510, 0.447, 0.376, 0.68)
\t\t\tdraw_rect(sr, p_fill, true)
\t\t\tvar p_edge := Color(0.831, 0.608, 0.259, pp_a)
\t\t\tdraw_dashed_line(sr.position, Vector2(sr.end.x, sr.position.y), p_edge, 1.2, 4.0)
\t\t\tdraw_dashed_line(Vector2(sr.end.x, sr.position.y), sr.end, p_edge, 1.2, 4.0)
\t\t\tdraw_dashed_line(sr.end, Vector2(sr.position.x, sr.end.y), p_edge, 1.2, 4.0)
\t\t\tdraw_dashed_line(Vector2(sr.position.x, sr.end.y), sr.position, p_edge, 1.2, 4.0)

\t# 7. Props, NPCs (with emotion shiver/bounce & sweat lines), Doors & Badges
\tvar font: Font = ThemeDB.fallback_font
\tvar near_data: Dictionary = nearby_target.get("data", {}) if (not nearby_target.is_empty() and nearby_target.get("data") is Dictionary) else {}
\tvar near_id: String = str(near_data.get("id", ""))

\tfor p_raw in prop_list:
\t\tvar pr: Dictionary = p_raw
\t\tvar pid: String = str(pr.get("id", ""))
\t\tif pid == "bd_beggar" and not GameState.has_flag("sharedTaroCh1"):
\t\t\tcontinue
\t\tif pid == "bd_child" and not GameState.has_flag("helpedChildCh3"):
\t\t\tcontinue
\t\tvar rect := Rect2(float(pr.get("x", 0)), float(pr.get("y", 0)), float(pr.get("w", 40)), float(pr.get("h", 40)))
\t\tif not rect.grow(80.0).intersects(vis_rect):
\t\t\tcontinue
\t\tvar c: Vector2 = rect.get_center()
\t\tvar kind: String = str(pr.get("kind", "flavor"))

\t\tif kind == "door":
\t\t\tvar locked: bool = GameState.is_door_locked(pr)
\t\t\tvar is_back: bool = str(pr.get("doorRole", "")) == "back"
\t\t\tvar req_flag: String = str(pr.get("requiresFlag", ""))
\t\t\tdraw_rect(rect, Color(0.259, 0.149, 0.141, 1.0) if locked else (Color(0.204, 0.227, 0.251, 1.0) if is_back else Color(0.400, 0.306, 0.176, 1.0)), true)
\t\t\tdraw_rect(rect, Color(0.722, 0.145, 0.118, 1.0) if locked else (Color(0.620, 0.671, 0.722, 1.0) if is_back else Color(0.831, 0.608, 0.259, 1.0)), false, 2.0)
\t\t\tif (not locked) and (not is_back) and req_flag != "":
\t\t\t\tvar glow_a: float = 0.25 + (sin(pulse_time * 4.0) + 1.0) * 0.22
\t\t\t\tdraw_rect(rect.grow(3.0), Color(0.949, 0.816, 0.482, glow_a), false, 3.0)
\t\t\tvar arrow: String = _door_arrow(pr, rw, rh)
\t\t\tvar arr_c := Color(0.839, 0.204, 0.165, 1.0) if locked else (Color(0.788, 0.824, 0.863, 1.0) if is_back else Color(0.949, 0.816, 0.482, 1.0))
\t\t\tdraw_string(font, Vector2(rect.position.x, c.y + 5.0), arrow, HORIZONTAL_ALIGNMENT_CENTER, rect.size.x, 14, arr_c)
\t\t\tif room_id == "ch2_pho_noi_thanh":
\t\t\t\tvar done_txt: String = ""
\t\t\t\tif pid == "door_factory": done_txt = "✓ Đã xong" if GameState.has_flag("persuadedFactory") else "Chưa xong"
\t\t\t\telif pid == "door_market": done_txt = "✓ Đã xong" if GameState.has_flag("persuadedMarket") else "Chưa xong"
\t\t\t\telif pid == "door_school": done_txt = "✓ Đã xong" if GameState.has_flag("persuadedSchool") else "Chưa xong"
\t\t\t\tif done_txt != "":
\t\t\t\t\tvar is_d: bool = done_txt.begins_with("✓")
\t\t\t\t\tvar bw: float = 64.0
\t\t\t\t\tdraw_rect(Rect2(c.x - bw * 0.5, rect.position.y - 16.0, bw, 13.0), Color(0.114, 0.302, 0.169, 1.0) if is_d else Color(0.290, 0.169, 0.086, 1.0), true)
\t\t\t\t\tdraw_string(font, Vector2(c.x - bw * 0.5, rect.position.y - 6.0), done_txt, HORIZONTAL_ALIGNMENT_CENTER, bw, 10, Color(0.663, 0.961, 0.722, 1.0) if is_d else Color(0.961, 0.769, 0.412, 1.0))
\t\telif kind == "save":
\t\t\tdraw_rect(rect, Color(0.341, 0.282, 0.196, 1.0), true)
\t\t\tdraw_rect(rect, Color(0.620, 0.576, 0.510, 1.0), false, 1.5)
\t\t\tvar p_alpha: float = 0.8 + sin(pulse_time * 4.0) * 0.2
\t\t\t_draw_radial_glow(c, 28.0 + sin(pulse_time * 3.5) * 4.0, Color(0.910, 0.773, 0.278, 0.28 * p_alpha), 6)
\t\t\tdraw_colored_polygon(PackedVector2Array([Vector2(c.x, c.y - 10.0 - sin(pulse_time * 5.0) * 1.4), Vector2(c.x + 8, c.y), Vector2(c.x, c.y + 10), Vector2(c.x - 8, c.y)]), Color(0.831, 0.608, 0.259, p_alpha))
\t\t\tfor sp in range(3):
\t\t\t\tvar sp_age: float = fmod(pulse_time * 0.8 + float(sp) * 0.33, 1.0)
\t\t\t\tdraw_rect(Rect2(c.x + sin(pulse_time * 3.0 + float(sp) * 2.1) * 7.0, c.y - 6.0 - sp_age * 20.0, 2.0, 2.0), Color(0.910, 0.773, 0.278, (1.0 - sp_age) * 0.8), true)
\t\telif kind == "npc" or kind == "ba_dinh_spot":
\t\t\tvar emo_str: String = GameState.get_npc_mood(pid, str(pr.get("emotion", "")))
\t\t\tvar dx: float = 0.0
\t\t\tvar dy: float = 0.0
\t\t\tif emo_str == "fear":
\t\t\t\tdx = sin(pulse_time * 32.0 + c.x * 0.09) * 1.65
\t\t\t\tdy = cos(pulse_time * 27.0 + c.x * 0.03) * 0.45
\t\t\telif emo_str == "determined":
\t\t\t\tdy = -absf(sin(pulse_time * 5.2 + c.x * 0.03)) * 6.5
\t\t\tvar npc_breath: float = sin(pulse_time * 2.8 + c.x * 0.05) * 0.9
\t\t\tvar npc_sway: float = sin(pulse_time * 2.1 + c.y * 0.04) * 2.2
\t\t\tvar npc_blink: bool = fmod(pulse_time + c.x * 0.017, 3.8) > 3.66
\t\t\tdraw_set_transform(Vector2(c.x, c.y + 14.0), 0.0, Vector2(1.0, 0.46))
\t\t\tdraw_circle(Vector2.ZERO, 13.0, Color(0.0, 0.0, 0.0, 0.48))
\t\t\tdraw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
\t\t\tvar is_red_npc: bool = (pid.find("chi_hanh") != -1 or pid.find("leader") != -1)
\t\t\tdraw_line(Vector2(c.x + dx, c.y - 5.0 + dy + npc_breath), Vector2(c.x + dx - 7.0 + npc_sway, c.y + 8.0 + dy), Color(0.839, 0.204, 0.165, 1.0) if is_red_npc else Color(0.557, 0.169, 0.149, 1.0), 2.5, true)
\t\t\tvar nr := Rect2(c.x - 8.0 + dx, c.y - 6.0 + dy + npc_breath, 16.0, 18.0 - npc_breath * 0.4)
\t\t\tdraw_rect(nr, Color(0.722, 0.145, 0.118, 1.0) if is_red_npc else Color(0.788, 0.745, 0.659, 1.0), true)
\t\t\tdraw_rect(nr, Color(0.043, 0.039, 0.035, 1.0), false, 1.2)
\t\t\tvar nh := Vector2(c.x + dx, c.y - 12.0 + dy + npc_breath * 1.1)
\t\t\tdraw_circle(nh, 8.0, Color(0.918, 0.886, 0.816, 1.0))
\t\t\tdraw_arc(nh, 8.0, 0.0, TAU, 20, Color(0.043, 0.039, 0.035, 1.0), 1.2)
\t\t\tif npc_blink:
\t\t\t\tdraw_line(nh + Vector2(-4.0, 0.0), nh + Vector2(-1.5, 0.0), Color(0.10, 0.09, 0.08, 1.0), 1.2)
\t\t\t\tdraw_line(nh + Vector2(1.5, 0.0), nh + Vector2(4.0, 0.0), Color(0.10, 0.09, 0.08, 1.0), 1.2)
\t\t\telse:
\t\t\t\tvar ne_c := Color(0.094, 0.086, 0.078, 1.0)
\t\t\t\tdraw_rect(Rect2(nh.x - 3.6, nh.y - 1.0, 2.0, 2.2), ne_c, true)
\t\t\t\tdraw_rect(Rect2(nh.x + 1.6, nh.y - 1.0, 2.0, 2.2), ne_c, true)
\t\t\tif emo_str == "calm":
\t\t\t\tdraw_arc(nh, 11.5, 0.0, TAU, 24, Color(0.373, 0.612, 0.349, 0.52), 1.5)
\t\t\tif emo_str == "fear":
\t\t\t\tvar swc := Color(0.706, 0.824, 0.902, 0.78)
\t\t\t\tdraw_line(Vector2(c.x - 12.0 + dx, c.y - 14.0 + dy), Vector2(c.x - 14.0 + dx, c.y - 10.0 + dy), swc, 1.2)
\t\t\t\tdraw_line(Vector2(c.x + 12.0 + dx, c.y - 14.0 + dy), Vector2(c.x + 14.0 + dx, c.y - 10.0 + dy), swc, 1.2)
\t\t\tvar auto_f: String = str(pr.get("autoCallFlag", ""))
\t\t\tif auto_f != "" and not GameState.has_flag(auto_f):
\t\t\t\tvar ar: float = float(pr.get("autoCallRadius", 88.0))
\t\t\t\tvar segs_r: int = 36
\t\t\t\tfor si in range(0, segs_r, 2):
\t\t\t\t\tvar a0: float = TAU * float(si) / float(segs_r)
\t\t\t\t\tvar a1: float = TAU * float(si + 1) / float(segs_r)
\t\t\t\t\tdraw_line(c + Vector2(cos(a0), sin(a0)) * ar, c + Vector2(cos(a1), sin(a1)) * ar, Color(0.839, 0.204, 0.165, 0.42), 1.2)
\t\t\tif pid == "bab_tanks":
\t\t\t\tdraw_rect(Rect2(rect.position.x + 12, rect.position.y - 40, 62, 34), Color(0.220, 0.231, 0.180, 1.0), true)
\t\t\t\tdraw_rect(Rect2(rect.position.x + 12, rect.position.y + 62, 62, 34), Color(0.220, 0.231, 0.180, 1.0), true)
\t\t\t\tdraw_rect(Rect2(rect.position.x - 16, rect.position.y - 26, 36, 7), Color(0.118, 0.122, 0.094, 1.0), true)
\t\t\t\tdraw_rect(Rect2(rect.position.x - 16, rect.position.y + 75, 36, 7), Color(0.118, 0.122, 0.094, 1.0), true)
\t\telif kind == "flag_stack" or kind == "flagpole":
\t\t\tdraw_rect(Rect2(rect.position.x + 8, rect.position.y + 8, rect.size.x - 16, rect.size.y - 16), Color(0.722, 0.145, 0.118, 1.0), true)
\t\t\tdraw_circle(c, 6.0, Color(0.910, 0.773, 0.278, 1.0))
\t\telif kind == "distract":
\t\t\tdraw_set_transform(Vector2(c.x, c.y + 12.0), 0.0, Vector2(1.0, 0.38))
\t\t\tdraw_circle(Vector2.ZERO, 13.0, Color(0.0, 0.0, 0.0, 0.42))
\t\t\tdraw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
\t\t\tdraw_rect(Rect2(rect.position.x + 5.0, rect.position.y + 6.0, maxf(4.0, rect.size.x - 10.0), maxf(4.0, rect.size.y - 10.0)), Color(0.322, 0.349, 0.369, 1.0), true)
\t\t\tdraw_rect(Rect2(rect.position.x + 3.0, rect.position.y + 4.0, maxf(4.0, rect.size.x - 6.0), 6.0), Color(0.486, 0.525, 0.553, 1.0), true)
\t\t\tdraw_rect(Rect2(rect.position.x + 5.0, rect.position.y + 6.0, maxf(4.0, rect.size.x - 10.0), maxf(4.0, rect.size.y - 10.0)), Color(0.831, 0.608, 0.259, 1.0), false, 1.2)
\t\telif kind == "secret_door":
\t\t\tvar unlocked_sd: bool = GameState.has_flag("sideQuest_CipherSolved")
\t\t\tdraw_rect(rect, Color(0.243, 0.341, 0.231, 1.0) if unlocked_sd else Color(0.231, 0.157, 0.133, 1.0), true)
\t\t\tdraw_rect(rect, Color(0.910, 0.773, 0.278, 1.0) if unlocked_sd else Color(0.722, 0.145, 0.118, 1.0), false, 2.0)
\t\t\tdraw_string(font, Vector2(rect.position.x, c.y + 4.0), "★" if unlocked_sd else "⚿", HORIZONTAL_ALIGNMENT_CENTER, rect.size.x, 12, Color(0.910, 0.773, 0.278, 1.0) if unlocked_sd else Color(0.831, 0.608, 0.259, 1.0))
\t\telse:
\t\t\tdraw_rect(rect, Color(0.212, 0.176, 0.137, 1.0) if kind == "secret" else Color(0.290, 0.247, 0.196, 1.0), true)
\t\t\tdraw_rect(rect, Color(0.831, 0.608, 0.259, 1.0) if kind == "secret" else Color(0.620, 0.576, 0.510, 1.0), false, 1.5)
\t\t\tif pid == "rap_sq_cipher":
\t\t\t\tvar flick_c: float = 0.25 + absf(sin(pulse_time * 7.8) * cos(pulse_time * 3.1)) * 0.45
\t\t\t\t_draw_radial_glow(c, 42.0, Color(0.961, 0.824, 0.431, flick_c), 8)

\t\t# Courier 60px safe-zone visual ring
\t\tif pid == "p2_sq_courier":
\t\t\tvar segs_c: int = 32
\t\t\tfor ci in range(0, segs_c, 2):
\t\t\t\tvar ca0: float = TAU * float(ci) / float(segs_c)
\t\t\t\tvar ca1: float = TAU * float(ci + 1) / float(segs_c)
\t\t\t\tdraw_line(c + Vector2(cos(ca0), sin(ca0)) * 60.0, c + Vector2(cos(ca1), sin(ca1)) * 60.0, Color(0.482, 0.722, 0.459, 0.48), 1.5)

\t\tif pid == near_id or pid == hovered_target_id:
\t\t\tvar is_hov: bool = (pid == hovered_target_id)
\t\t\tdraw_rect(rect.grow(3.0), Color(0.965, 0.820, 0.333, 1.0) if is_hov else Color(0.918, 0.886, 0.816, 1.0), false, 2.5 if is_hov else 2.0)

\t# Expanding distraction noise ripple
\tif not _noise_ripple.is_empty():
\t\tvar rt: float = clampf(float(_noise_ripple.get("age", 0.0)) / maxf(0.1, float(_noise_ripple.get("duration", 1.5))), 0.0, 1.0)
\t\tvar rpos := Vector2(float(_noise_ripple.get("x", 0.0)), float(_noise_ripple.get("y", 0.0)))
\t\tvar r_max: float = float(_noise_ripple.get("max_r", 220.0))
\t\tdraw_arc(rpos, 16.0 + rt * r_max, 0.0, TAU, 48, Color(0.839, 0.204, 0.165, maxf(0.0, 0.85 * (1.0 - rt))), 2.2)

\t# 8. Floating world-space "Click / Z" badge right above nearby target + bobbing gold objective arrow
\tif (not _obj_target.is_empty()) and (not input_blocked):
\t\tvar ox_t: float = float(_obj_target.get("x", 0.0))
\t\tvar oy_t: float = float(_obj_target.get("y", 0.0)) - 34.0 + sin(pulse_time * 5.0) * 5.0
\t\tdraw_colored_polygon(PackedVector2Array([Vector2(ox_t, oy_t + 10.0), Vector2(ox_t - 7.0, oy_t - 2.0), Vector2(ox_t + 7.0, oy_t - 2.0)]), Color(0.949, 0.816, 0.349, 0.96))

\tif (not nearby_target.is_empty()) and (not input_blocked) and (not near_data.is_empty()):
\t\tvar tx: float = float(near_data.get("x", 0)) + float(near_data.get("w", 40)) * 0.5
\t\tvar ty: float = float(near_data.get("y", 0)) - 14.0
\t\tdraw_rect(Rect2(tx - 32.0, ty - 14.0, 64.0, 20.0), Color(0.043, 0.039, 0.035, 0.92), true)
\t\tdraw_rect(Rect2(tx - 32.0, ty - 14.0, 64.0, 20.0), Color(0.831, 0.608, 0.259, 1.0), false, 1.5)
\t\tdraw_string(font, Vector2(tx - 32.0, ty - 1.0), "Click / Z", HORIZONTAL_ALIGNMENT_CENTER, 64.0, 10, Color(0.918, 0.886, 0.816, 1.0))
`;
}

function buildMainGd(): string {
  return `extends Node2D

const UiTheme = preload("res://scripts/ui_theme.gd")
const RoomControllerScript = preload("res://scripts/room_controller.gd")
const HudUiScript = preload("res://scripts/hud_ui.gd")
const DialogueUiScript = preload("res://scripts/dialogue_ui.gd")
const TitleDioramaScript = preload("res://scripts/title_diorama.gd")
const RouteMapUiScript = preload("res://scripts/route_map_ui.gd")
const CinematicUiScript = preload("res://scripts/cinematic_ui.gd")
const ChapterHistoryUiScript = preload("res://scripts/chapter_history_ui.gd")

var room_ctrl: Node2D
var hud: CanvasLayer
var dialogue: CanvasLayer
var route_map: CanvasLayer
var cinematic: CanvasLayer
var chapter_history: CanvasLayer
var title_layer: CanvasLayer
var title_diorama: Control
var title_left_col: Control
var prologue_layer: CanvasLayer
var prologue_page: int = 0
var prologue_kicker: Label
var prologue_title: Label
var prologue_body: Label
var prologue_btn: Button

var name_input: LineEdit
var gender_nam_btn: Button
var gender_nu_btn: Button
var selected_gender: String = "nam"
var title_load_btn: Button
var title_arc_btn: Button
var title_device_btn: Button

var device_layer: CanvasLayer
var device_pc_card: PanelContainer
var device_mobile_card: PanelContainer
var device_pc_check: Label
var device_mobile_check: Label
var device_close_btn: Button

var overlay_layer: CanvasLayer
var overlay_kicker: Label
var overlay_title: Label
var overlay_body: Label
var overlay_retry_btn: Button
var overlay_free_roam_btn: Button
var is_gameover_mode: bool = false
var _restart_from_beginning: bool = false
var _intro_seq_phase: String = "none"
var _intro_seq_timer: float = 0.0
var _pending_ending_after_cinematic: bool = false
var _pending_transition_args: Dictionary = {}

func _ready() -> void:
\troom_ctrl = RoomControllerScript.new()
\tadd_child(room_ctrl)
\troom_ctrl.door_triggered.connect(_on_door_triggered)
\troom_ctrl.encounter_triggered.connect(_on_encounter_triggered)
\troom_ctrl.guard_spotted_for_heartbeat.connect(_on_guard_spotted_heartbeat)

\thud = HudUiScript.new()
\tadd_child(hud)
\thud.skip_map_pressed.connect(_on_hud_skip_map)
\thud.interact_pressed.connect(_on_hud_interact)
\thud.return_title_pressed.connect(_show_title)
\thud.route_map_pressed.connect(_on_route_map_open_view)
\thud.pause_toggled.connect(_on_hud_pause_toggled)
\thud.modal_closed.connect(_on_hud_modal_closed)
\thud.heartbeat_won.connect(_on_heartbeat_won)
\thud.heartbeat_failed.connect(_on_heartbeat_failed)
\thud.touch_input_changed.connect(_on_hud_touch_input)
\thud.save_loaded.connect(_on_hud_save_loaded)
\troom_ctrl.stance_changed.connect(hud.update_stance)
\troom_ctrl.pasting_changed.connect(hud.update_pasting)
\troom_ctrl.minimap_updated.connect(hud.update_minimap)
\troom_ctrl.detection_updated.connect(hud.set_detection_state)
\thud.visible = false

\tdialogue = DialogueUiScript.new()
\tadd_child(dialogue)
\tdialogue.encounter_closed.connect(_on_dialogue_closed)

\troute_map = RouteMapUiScript.new()
\tadd_child(route_map)
\troute_map.closed.connect(_on_route_map_closed)
\troute_map.room_selected.connect(_on_route_map_room_selected)

\tcinematic = CinematicUiScript.new()
\tadd_child(cinematic)
\tcinematic.sequence_completed.connect(_on_cinematic_completed)

\tchapter_history = ChapterHistoryUiScript.new()
\tadd_child(chapter_history)
\tchapter_history.history_closed.connect(_on_chapter_history_closed)

\tGameState.room_change_requested.connect(_on_room_change_requested)
\tGameState.transition_requested.connect(_on_transition_requested)
\tGameState.cinematic_requested.connect(_on_cinematic_requested)
\tGameState.game_over_requested.connect(_show_game_over)
\tGameState.ending_requested.connect(_show_ending)

\t_build_title_ui()
\t_build_prologue_ui()
\t_build_device_ui()
\t_build_overlay_ui()
\t_show_title()

func _on_hud_skip_map() -> void:
\tGameState.skip_to_next_map()

func _on_hud_interact() -> void:
\troom_ctrl.trigger_nearby()

func _on_hud_touch_input(vec: Vector2, breath_held: bool) -> void:
\troom_ctrl.set_touch_input(vec, breath_held)

func _on_hud_save_loaded() -> void:
\t_enter_playing()

func _on_hud_pause_toggled(p: bool) -> void:
\troom_ctrl.set_input_blocked(p)

func _on_hud_modal_closed() -> void:
\t_refresh_title_device_btn()
\tif title_layer != null and title_layer.visible:
\t\thud.layer = 15
\t\thud.visible = false

func _on_dialogue_closed(_closing_id: String) -> void:
\thud.set_encounter_open(false)
\tif (not route_map.is_open) and (not cinematic.is_open) and (not overlay_layer.visible):
\t\troom_ctrl.set_input_blocked(false)

func _on_route_map_open_view() -> void:
\tif title_layer.visible or prologue_layer.visible or overlay_layer.visible or cinematic.is_open:
\t\treturn
\troom_ctrl.set_input_blocked(true)
\troute_map.open_view()

func _on_route_map_closed() -> void:
\tif (not dialogue.is_open) and (not cinematic.is_open) and (not hud.is_modal_open()) and (not overlay_layer.visible) and (not title_layer.visible):
\t\troom_ctrl.set_input_blocked(false)

func _on_transition_requested(from_id: String, to_id: String, interlude: Dictionary) -> void:
\troom_ctrl.set_input_blocked(true)
\tvar from_ch: int = int(GameState.get_room(from_id).get("chapter", 1))
\tvar to_ch: int = int(GameState.get_room(to_id).get("chapter", from_ch))
\tif to_ch > from_ch and chapter_history != null:
\t\t_pending_transition_args = {"from": from_id, "to": to_id, "interlude": interlude}
\t\thud.visible = false
\t\tchapter_history.open_chapter(from_ch)
\t\treturn
\troute_map.open_transition(from_id, to_id, interlude)

func _on_chapter_history_closed(done_ch: int) -> void:
\tif done_ch == 3:
\t\t_show_ending()
\t\treturn
\tif not _pending_transition_args.is_empty():
\t\tvar args: Dictionary = _pending_transition_args
\t\t_pending_transition_args = {}
\t\thud.visible = true
\t\troute_map.open_transition(str(args.get("from", "")), str(args.get("to", "")), args.get("interlude", {}))
\telse:
\t\thud.visible = true
\t\troom_ctrl.set_input_blocked(false)

func _on_cinematic_requested(seq_id: String) -> void:
\t_pending_ending_after_cinematic = (seq_id == "declaration_2_9")
\thud.visible = false
\tif room_ctrl.fog_layer != null:
\t\troom_ctrl.fog_layer.visible = false
\troom_ctrl.set_input_blocked(true)
\tcinematic.play(seq_id)

func _on_cinematic_completed(seq_id: String) -> void:
\tif _pending_ending_after_cinematic or seq_id == "declaration_2_9":
\t\t_pending_ending_after_cinematic = false
\t\tif chapter_history != null:
\t\t\tchapter_history.open_chapter(3)
\t\telse:
\t\t\t_show_ending()
\t\treturn
\tif not title_layer.visible:
\t\thud.visible = true
\t\troom_ctrl.set_input_blocked(false)
\t\troom_ctrl._update_fog()
\t\thud.refresh()

func _on_title_continue() -> void:
\tSoundEngine.play_sfx("ui_click")
\thud.layer = 40
\thud.set_chrome_visible(false)
\thud.visible = true
\thud.open_save_load("load")

func _on_title_open_archive() -> void:
\tSoundEngine.play_sfx("ui_click")
\thud.layer = 40
\thud.set_chrome_visible(false)
\thud.visible = true
\thud.open_archive()

func _on_title_open_settings() -> void:
\tSoundEngine.play_sfx("ui_click")
\thud.layer = 40
\thud.set_chrome_visible(false)
\thud.visible = true
\thud.open_settings()

func _on_title_open_credits() -> void:
\tSoundEngine.play_sfx("ui_click")
\thud.layer = 40
\thud.set_chrome_visible(false)
\thud.visible = true
\thud.open_credits()

func _on_title_quit() -> void:
\tSoundEngine.play_sfx("ui_click")
\tif OS.has_feature("web"):
\t\tGameState.toast_requested.emit("Bạn có thể đóng tab trình duyệt để rời phố.")
\telse:
\t\tget_tree().quit()

func _on_guard_spotted_heartbeat(guard_label: String) -> void:
\tif hud.visible and not overlay_layer.visible and not title_layer.visible:
\t\troom_ctrl.set_input_blocked(true)
\t\thud.start_heartbeat_duel(guard_label)

func _on_heartbeat_won() -> void:
\troom_ctrl.set_input_blocked(false)
\troom_ctrl.on_heartbeat_won_relief()
\thud.show_toast("Thoát hiểm! Nhịp tim đã ổn định — lính tuần mất dấu!")

func _on_heartbeat_failed(reason: Dictionary) -> void:
\tGameState.total_defeats += 1
\tGameState.global_defeats += 1
\tGameState._save_global_archive()
\t_show_game_over(reason)

func _on_overlay_retry() -> void:
\tSoundEngine.play_sfx("ui_click")
\tif is_gameover_mode and _restart_from_beginning:
\t\t_restart_from_beginning = false
\t\toverlay_layer.visible = false
\t\tGameState.start_new_game(GameState.player_name, GameState.gender)
\t\t_start_game()
\telif is_gameover_mode:
\t\toverlay_layer.visible = false
\t\tGameState.restore_checkpoint()
\t\t_enter_playing()
\telse:
\t\toverlay_layer.visible = false
\t\t_open_prologue()

func _on_overlay_free_roam() -> void:
\tSoundEngine.play_sfx("ui_click")
\toverlay_layer.visible = false
\tGameState.enter_free_roam()
\troom_ctrl.build_room(GameState.room_id, GameState.player_pos)
\t_enter_playing()
\thud.show_toast("Chế độ Dạo Phố Tự Do: Lính tuần không bắt giữ. Chọn bất kỳ địa điểm nào trên Lộ trình [M]!")
\t_on_route_map_open_view()

func _on_route_map_room_selected(rid: String) -> void:
\tGameState.jump_to_room_free_roam(rid)
\troute_map.close_map()
\t_enter_playing()
\thud.refresh()
\troom_ctrl.set_input_blocked(false)

func _build_title_ui() -> void:
\ttitle_layer = CanvasLayer.new()
\ttitle_layer.layer = 30
\tadd_child(title_layer)

\t# Full-screen pure ink backdrop + live animated Hanoi window diorama (exact Web match!)
\ttitle_diorama = TitleDioramaScript.new()
\ttitle_layer.add_child(title_diorama)

\t# Frameless left column anchored cleanly to the left edge (NO gold box border!)
\tvar left_col := VBoxContainer.new()
\ttitle_left_col = left_col
\tleft_col.anchor_left = 0.06
\tleft_col.anchor_right = 0.44
\tleft_col.anchor_top = 0.08
\tleft_col.anchor_bottom = 0.94
\tleft_col.add_theme_constant_override("separation", 10)
\ttitle_layer.add_child(left_col)

\tvar kicker := Label.new()
\tkicker.text = "HÀ NỘI · MÙA THU 1945 · 3 CHƯƠNG LỊCH SỬ"
\tkicker.add_theme_font_size_override("font_size", 11)
\tkicker.add_theme_color_override("font_color", UiTheme.COL_GOLD)
\tleft_col.add_child(kicker)

\tvar title_row := HBoxContainer.new()
\ttitle_row.add_theme_constant_override("separation", 12)
\tleft_col.add_child(title_row)
\tvar bar_red := ColorRect.new()
\tbar_red.color = UiTheme.COL_CRIMSON
\tbar_red.custom_minimum_size = Vector2(7, 84)
\ttitle_row.add_child(bar_red)
\tvar title_v := VBoxContainer.new()
\ttitle_v.add_theme_constant_override("separation", 2)
\ttitle_row.add_child(title_v)
\tvar title := Label.new()
\ttitle.text = "NGỌN LỬA\\nDƯỚI TRO TÀN"
\ttitle.add_theme_font_size_override("font_size", 36)
\ttitle.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\ttitle_v.add_child(title)
\tvar underline := ColorRect.new()
\tunderline.color = UiTheme.COL_CRIMSON
\tunderline.custom_minimum_size = Vector2(220, 3)
\ttitle_v.add_child(underline)

\tvar desc := Label.new()
\tdesc.text = "Thử thách lòng kiên nhẫn, trí tuệ và kỷ luật bất bạo động từ đêm tối Phố Hàng Phèn tới nắng thu Quảng trường Ba Đình."
\tdesc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tdesc.add_theme_font_size_override("font_size", 13)
\tdesc.add_theme_color_override("font_color", UiTheme.COL_MUTED)
\tleft_col.add_child(desc)

\tvar form_h := HBoxContainer.new()
\tform_h.add_theme_constant_override("separation", 8)
\tleft_col.add_child(form_h)

\tname_input = LineEdit.new()
\tname_input.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tname_input.text = "Minh"
\tname_input.placeholder_text = "Tên nhân vật..."
\tUiTheme.style_line_edit(name_input)
\tform_h.add_child(name_input)

\tgender_nam_btn = Button.new()
\tgender_nam_btn.focus_mode = Control.FOCUS_NONE
\tgender_nam_btn.text = "Nam"
\tgender_nam_btn.custom_minimum_size = Vector2(58, 0)
\tgender_nam_btn.pressed.connect(_set_gender.bind("nam"))
\tform_h.add_child(gender_nam_btn)

\tgender_nu_btn = Button.new()
\tgender_nu_btn.focus_mode = Control.FOCUS_NONE
\tgender_nu_btn.text = "Nữ"
\tgender_nu_btn.custom_minimum_size = Vector2(58, 0)
\tgender_nu_btn.pressed.connect(_set_gender.bind("nu"))
\tform_h.add_child(gender_nu_btn)
\t_set_gender("nam")

\tvar menu_gap := Control.new()
\tmenu_gap.custom_minimum_size = Vector2(0, 6)
\tleft_col.add_child(menu_gap)

\t# Frameless left-aligned arrow menu items (exact TitleScreen.tsx order!)
\ttitle_load_btn = Button.new()
\ttitle_load_btn.focus_mode = Control.FOCUS_NONE
\ttitle_load_btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
\ttitle_load_btn.text = "→  Tiếp Tục"
\tUiTheme.style_button(title_load_btn, "frameless", 16)
\ttitle_load_btn.pressed.connect(_on_title_continue)
\tleft_col.add_child(title_load_btn)

\tvar b_start := Button.new()
\tb_start.focus_mode = Control.FOCUS_NONE
\tb_start.alignment = HORIZONTAL_ALIGNMENT_LEFT
\tb_start.text = "▸  Bắt Đầu Mới"
\tUiTheme.style_button(b_start, "frameless_primary", 17)
\tb_start.pressed.connect(_start_intro_sequence)
\tleft_col.add_child(b_start)

\ttitle_arc_btn = Button.new()
\ttitle_arc_btn.focus_mode = Control.FOCUS_NONE
\ttitle_arc_btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
\ttitle_arc_btn.text = "→  Hồi Ức Đã Qua (%d/34 · %d/23 · %d thất bại)" % [GameState.global_secrets.size(), GameState.global_docs.size(), GameState.global_defeats]
\tUiTheme.style_button(title_arc_btn, "frameless", 15)
\ttitle_arc_btn.pressed.connect(_on_title_open_archive)
\tleft_col.add_child(title_arc_btn)

\tvar b_set := Button.new()
\tb_set.focus_mode = Control.FOCUS_NONE
\tb_set.alignment = HORIZONTAL_ALIGNMENT_LEFT
\tb_set.text = "→  Thiết Lập"
\tUiTheme.style_button(b_set, "frameless", 15)
\tb_set.pressed.connect(_on_title_open_settings)
\tleft_col.add_child(b_set)

\ttitle_device_btn = Button.new()
\ttitle_device_btn.focus_mode = Control.FOCUS_NONE
\ttitle_device_btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
\ttitle_device_btn.text = "→  Thiết Bị: PC (Bàn phím)"
\tUiTheme.style_button(title_device_btn, "frameless", 15)
\ttitle_device_btn.pressed.connect(_open_device_modal)
\tleft_col.add_child(title_device_btn)

\tvar b_cred := Button.new()
\tb_cred.focus_mode = Control.FOCUS_NONE
\tb_cred.alignment = HORIZONTAL_ALIGNMENT_LEFT
\tb_cred.text = "→  Lời Cảm Ơn"
\tUiTheme.style_button(b_cred, "frameless", 15)
\tb_cred.pressed.connect(_on_title_open_credits)
\tleft_col.add_child(b_cred)

\tvar b_quit := Button.new()
\tb_quit.focus_mode = Control.FOCUS_NONE
\tb_quit.alignment = HORIZONTAL_ALIGNMENT_LEFT
\tb_quit.text = "→  Rời Phố"
\tUiTheme.style_button(b_quit, "frameless", 15)
\tb_quit.pressed.connect(_on_title_quit)
\tleft_col.add_child(b_quit)

\tvar spacer := Control.new()
\tspacer.size_flags_vertical = Control.SIZE_EXPAND_FILL
\tleft_col.add_child(spacer)

\tvar hint := Label.new()
\thint.text = "WASD/Mũi tên Di chuyển · Shift Chạy (3s/5s/3s) · Ctrl Rón rén · Q Im lặng · Q/E (hoặc Chuột trái/phải) Nhịp tim · Click/Z Tương tác"
\thint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\thint.add_theme_font_size_override("font_size", 11)
\thint.add_theme_color_override("font_color", Color(0.620, 0.576, 0.510, 0.72))
\tleft_col.add_child(hint)

func _set_gender(g: String) -> void:
\tselected_gender = g
\tUiTheme.style_button(gender_nam_btn, "primary" if g == "nam" else "default", 13)
\tUiTheme.style_button(gender_nu_btn, "primary" if g == "nu" else "default", 13)
\tif is_inside_tree() and title_layer != null and title_layer.visible:
\t\tSoundEngine.play_sfx("tab_switch")

func _build_prologue_ui() -> void:
\tprologue_layer = CanvasLayer.new()
\tprologue_layer.layer = 32
\tprologue_layer.visible = false
\tadd_child(prologue_layer)

\tvar bg := ColorRect.new()
\tbg.color = UiTheme.COL_INK
\tbg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\tprologue_layer.add_child(bg)

\tvar box := PanelContainer.new()
\tbox.anchor_left = 0.16
\tbox.anchor_right = 0.84
\tbox.anchor_top = 0.16
\tbox.anchor_bottom = 0.84
\tbox.add_theme_stylebox_override("panel", UiTheme.make_style(Color(0.06, 0.052, 0.046, 0.98), UiTheme.COL_GOLD, 2, 32, 26, 2))
\tprologue_layer.add_child(box)

\tvar v := VBoxContainer.new()
\tv.add_theme_constant_override("separation", 14)
\tbox.add_child(v)

\tprologue_kicker = Label.new()
\tprologue_kicker.add_theme_color_override("font_color", UiTheme.COL_GOLD)
\tprologue_kicker.add_theme_font_size_override("font_size", 12)
\tv.add_child(prologue_kicker)

\tprologue_title = Label.new()
\tprologue_title.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\tprologue_title.add_theme_font_size_override("font_size", 26)
\tv.add_child(prologue_title)

\tprologue_body = Label.new()
\tprologue_body.size_flags_vertical = Control.SIZE_EXPAND_FILL
\tprologue_body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tprologue_body.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\tprologue_body.add_theme_font_size_override("font_size", 15)
\tv.add_child(prologue_body)

\tvar foot := HBoxContainer.new()
\tfoot.alignment = BoxContainer.ALIGNMENT_END
\tv.add_child(foot)
\tprologue_btn = Button.new()
\tprologue_btn.focus_mode = Control.FOCUS_NONE
\tprologue_btn.custom_minimum_size = Vector2(220, 42)
\tUiTheme.style_button(prologue_btn, "primary", 14)
\tprologue_btn.pressed.connect(_advance_prologue)
\tfoot.add_child(prologue_btn)

func _open_prologue() -> void:
\tSoundEngine.play_sfx("ui_click")
\tGameState.start_new_game(name_input.text, selected_gender)
\ttitle_layer.visible = false
\tprologue_page = 0
\t_render_prologue_page()
\tprologue_layer.visible = true

func _render_prologue_page() -> void:
\tif prologue_page == 0:
\t\tprologue_kicker.text = "CHƯƠNG 1 · ĐÊM TRƯỚC CƠN BÃO"
\t\tprologue_title.text = "Hà Nội, những tháng đói kém nhất năm 1945"
\t\tprologue_body.text = "Đêm 9/3/1945, quân Nhật nổ súng đảo chính lật đổ Pháp tại Đông Dương. Cũng trong tháng Ba ấy, nạn đói Ất Dậu lên tới đỉnh điểm.\\n\\nĐèn đường tắt ngấm từ lâu, lính tuần đi lại suốt đêm. %s chỉ là một người dân thường — không vũ khí, không siêu năng lực. Chỉ có lòng kiên nhẫn, trí tuệ và quả cảm âm thầm giữa đêm tối." % GameState.player_name
\t\tprologue_btn.text = "Hướng dẫn điều khiển →"
\telse:
\t\tprologue_kicker.text = "CHUẨN BỊ BƯỚC VÀO ĐÊM"
\t\tprologue_title.text = "Phím điều khiển & Quy tắc sinh tồn"
\t\tprologue_body.text = "• WASD / Phím mũi tên: Di chuyển  ·  Giữ Shift: Chạy nhanh (tối đa 3s, hồi 5s khi cạn / 3s khi còn)  ·  Giữ Ctrl: Rón rén.\\n• Click chuột / E / Z / Enter: Tương tác NPC, cửa, vật gây tiếng động (thùng/xô), dán truyền đơn.\\n• Q: Im lặng đứng yên  ·  Space: Nín thở trong bóng tối. Bị đèn pin soi 0.5s sẽ vào màn giữ nhịp tim (Q/E hoặc Chuột trái/phải).\\n• Esc: Tạm dừng (Lộ trình [M], Ký ức [C], Túi vải [I], Lưu 3 ô)."
\t\tprologue_btn.text = "Vào Gác trọ Phố Hàng Phèn"

func _advance_prologue() -> void:
\tSoundEngine.play_sfx("paper" if prologue_page == 0 else "ui_click")
\tif prologue_page == 0:
\t\tprologue_page = 1
\t\t_render_prologue_page()
\telse:
\t\tprologue_layer.visible = false
\t\tif title_diorama != null and title_diorama.has_method("start_window_zoom"):
\t\t\t_intro_seq_phase = "zooming"
\t\t\t_intro_seq_timer = 0.0
\t\t\tif title_left_col != null:
\t\t\t\ttitle_left_col.visible = false
\t\t\ttitle_layer.visible = true
\t\t\ttitle_diorama.start_window_zoom()
\t\telse:
\t\t\t_start_game()

func _start_intro_sequence() -> void:
\tSoundEngine.play_sfx("door_open")
\tGameState.start_new_game(name_input.text, selected_gender)
\tprologue_layer.visible = false
\tif device_layer != null:
\t\tdevice_layer.visible = false
\tif title_diorama != null and title_diorama.has_method("start_window_zoom"):
\t\t_intro_seq_phase = "zooming"
\t\t_intro_seq_timer = 0.0
\t\tif title_left_col != null:
\t\t\ttitle_left_col.visible = false
\t\ttitle_layer.visible = true
\t\ttitle_diorama.start_window_zoom()
\telse:
\t\t_start_game()

func _refresh_title_device_btn() -> void:
\tif title_device_btn != null:
\t\tvar mode_str: String = "Mobile (Cảm ứng)" if GameState.touch_controls_enabled else "PC (Bàn phím)"
\t\ttitle_device_btn.text = "→  Thiết Bị: %s" % mode_str

func _refresh_device_cards() -> void:
\tif device_pc_card == null or device_mobile_card == null:
\t\treturn
\tvar is_mob: bool = GameState.touch_controls_enabled
\tvar pc_sel: bool = not is_mob
\tdevice_pc_card.add_theme_stylebox_override("panel", UiTheme.make_style(Color(0.28, 0.10, 0.08, 0.94) if pc_sel else Color(0.102, 0.086, 0.071, 0.98), UiTheme.COL_GOLD if pc_sel else Color(0.92, 0.89, 0.82, 0.22), 2, 20, 18, 2))
\tdevice_mobile_card.add_theme_stylebox_override("panel", UiTheme.make_style(Color(0.28, 0.10, 0.08, 0.94) if is_mob else Color(0.102, 0.086, 0.071, 0.98), UiTheme.COL_GOLD if is_mob else Color(0.92, 0.89, 0.82, 0.22), 2, 20, 18, 2))
\tif device_pc_check != null:
\t\tdevice_pc_check.visible = pc_sel
\tif device_mobile_check != null:
\t\tdevice_mobile_check.visible = is_mob
\tif device_close_btn != null:
\t\tdevice_close_btn.visible = GameState.device_selected

func _open_device_modal() -> void:
\tSoundEngine.play_sfx("ui_click")
\t_refresh_device_cards()
\tif device_layer != null:
\t\tdevice_layer.visible = true

func _close_device_modal() -> void:
\tSoundEngine.play_sfx("ui_click")
\tif device_layer != null:
\t\tdevice_layer.visible = false

func _select_device(is_mobile: bool) -> void:
\tSoundEngine.play_sfx("paper")
\tGameState.touch_controls_enabled = is_mobile
\tGameState.device_selected = true
\tGameState.save_settings()
\t_refresh_device_cards()
\t_refresh_title_device_btn()
\tif hud != null:
\t\thud.refresh()
\tif device_layer != null:
\t\tdevice_layer.visible = false

func _build_device_ui() -> void:
\tdevice_layer = CanvasLayer.new()
\tdevice_layer.layer = 45
\tdevice_layer.visible = false
\tadd_child(device_layer)

\tvar dim := ColorRect.new()
\tdim.color = Color(0.0, 0.0, 0.0, 0.62)
\tdim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\tdevice_layer.add_child(dim)

\tvar center := CenterContainer.new()
\tcenter.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\tdevice_layer.add_child(center)

\tvar card := PanelContainer.new()
\tcard.custom_minimum_size = Vector2(720, 0)
\tcard.add_theme_stylebox_override("panel", UiTheme.make_style(Color(0.078, 0.067, 0.055, 0.99), UiTheme.COL_GOLD, 2, 28, 24, 2))
\tcenter.add_child(card)

\tvar v := VBoxContainer.new()
\tv.add_theme_constant_override("separation", 16)
\tcard.add_child(v)

\tvar hdr := VBoxContainer.new()
\thdr.add_theme_constant_override("separation", 4)
\tv.add_child(hdr)

\tvar kick := Label.new()
\tkick.text = "THIẾT LẬP ĐIỀU KHIỂN · NGỌN LỬA DƯỚI TRO TÀN"
\tkick.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
\tkick.add_theme_font_size_override("font_size", 11)
\tkick.add_theme_color_override("font_color", UiTheme.COL_GOLD)
\thdr.add_child(kick)

\tvar h2 := Label.new()
\th2.text = "BẠN ĐANG DÙNG THIẾT BỊ NÀO?"
\th2.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
\th2.add_theme_font_size_override("font_size", 24)
\th2.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\thdr.add_child(h2)

\tvar sub := Label.new()
\tsub.text = "Hệ thống sẽ tối ưu hóa cần điều khiển ảo và các phím chức năng phù hợp nhất với thiết bị của bạn."
\tsub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
\tsub.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tsub.add_theme_font_size_override("font_size", 12)
\tsub.add_theme_color_override("font_color", UiTheme.COL_MUTED)
\thdr.add_child(sub)

\tvar grid := HBoxContainer.new()
\tgrid.add_theme_constant_override("separation", 16)
\tv.add_child(grid)

\t# PC card
\tdevice_pc_card = PanelContainer.new()
\tdevice_pc_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tgrid.add_child(device_pc_card)
\tvar pc_v := VBoxContainer.new()
\tpc_v.add_theme_constant_override("separation", 6)
\tdevice_pc_card.add_child(pc_v)
\tvar pc_top := HBoxContainer.new()
\tpc_v.add_child(pc_top)
\tvar pc_t := Label.new()
\tpc_t.text = "Máy tính (PC / Laptop)"
\tpc_t.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tpc_t.add_theme_font_size_override("font_size", 16)
\tpc_t.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\tpc_top.add_child(pc_t)
\tdevice_pc_check = Label.new()
\tdevice_pc_check.text = "✓ Đang chọn"
\tdevice_pc_check.add_theme_font_size_override("font_size", 11)
\tdevice_pc_check.add_theme_color_override("font_color", UiTheme.COL_GOLD_LIGHT)
\tpc_top.add_child(device_pc_check)
\tvar pc_sub := Label.new()
\tpc_sub.text = "Bàn phím & Chuột"
\tpc_sub.add_theme_font_size_override("font_size", 12)
\tpc_sub.add_theme_color_override("font_color", UiTheme.COL_GOLD)
\tpc_v.add_child(pc_sub)
\tvar pc_list := Label.new()
\tpc_list.text = "• WASD / Mũi tên: Di chuyển\\n• Shift: Chạy (3s/5s/3s) · Ctrl: Rón rén\\n• Space: Nín thở · Q: Im lặng\\n• Q/E (Chuột trái/phải): Nhịp tim\\n✓ Ẩn joystick cho màn hình rộng thoáng"
\tpc_list.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tpc_list.size_flags_vertical = Control.SIZE_EXPAND_FILL
\tpc_list.add_theme_font_size_override("font_size", 12)
\tpc_list.add_theme_color_override("font_color", UiTheme.COL_MUTED)
\tpc_v.add_child(pc_list)
\tvar pc_btn := Button.new()
\tpc_btn.focus_mode = Control.FOCUS_NONE
\tpc_btn.text = "Chọn Máy Tính (PC)"
\tUiTheme.style_button(pc_btn, "primary", 13)
\tpc_btn.pressed.connect(_select_device.bind(false))
\tpc_v.add_child(pc_btn)

\t# Mobile card
\tdevice_mobile_card = PanelContainer.new()
\tdevice_mobile_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tgrid.add_child(device_mobile_card)
\tvar mb_v := VBoxContainer.new()
\tmb_v.add_theme_constant_override("separation", 6)
\tdevice_mobile_card.add_child(mb_v)
\tvar mb_top := HBoxContainer.new()
\tmb_v.add_child(mb_top)
\tvar mb_t := Label.new()
\tmb_t.text = "Điện thoại / Máy tính bảng"
\tmb_t.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tmb_t.add_theme_font_size_override("font_size", 16)
\tmb_t.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\tmb_top.add_child(mb_t)
\tdevice_mobile_check = Label.new()
\tdevice_mobile_check.text = "✓ Đang chọn"
\tdevice_mobile_check.add_theme_font_size_override("font_size", 11)
\tdevice_mobile_check.add_theme_color_override("font_color", UiTheme.COL_GOLD_LIGHT)
\tmb_top.add_child(device_mobile_check)
\tvar mb_sub := Label.new()
\tmb_sub.text = "Màn hình cảm ứng"
\tmb_sub.add_theme_font_size_override("font_size", 12)
\tmb_sub.add_theme_color_override("font_color", UiTheme.COL_GOLD)
\tmb_v.add_child(mb_sub)
\tvar mb_list := Label.new()
\tmb_list.text = "• Bật Cần điều khiển ảo (Joystick)\\n• Nút cảm ứng góc phải [Im lặng]\\n• Nút [Chạm] để tương tác vật thể\\n• Chạm trực tiếp cửa/NPC trên phố\\n✓ Tối ưu thao tác 2 tay trên cảm ứng"
\tmb_list.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\tmb_list.size_flags_vertical = Control.SIZE_EXPAND_FILL
\tmb_list.add_theme_font_size_override("font_size", 12)
\tmb_list.add_theme_color_override("font_color", UiTheme.COL_MUTED)
\tmb_v.add_child(mb_list)
\tvar mb_btn := Button.new()
\tmb_btn.focus_mode = Control.FOCUS_NONE
\tmb_btn.text = "Chọn Cảm Ứng (Mobile)"
\tUiTheme.style_button(mb_btn, "gold", 13)
\tmb_btn.pressed.connect(_select_device.bind(true))
\tmb_v.add_child(mb_btn)

\tvar foot := HBoxContainer.new()
\tv.add_child(foot)
\tvar f_note := Label.new()
\tf_note.text = "Bạn có thể đổi lại bất cứ lúc nào trong mục Thiết Lập [P] hoặc ngay trên màn hình chính."
\tf_note.size_flags_horizontal = Control.SIZE_EXPAND_FILL
\tf_note.add_theme_font_size_override("font_size", 11)
\tf_note.add_theme_color_override("font_color", UiTheme.COL_MUTED)
\tfoot.add_child(f_note)
\tdevice_close_btn = Button.new()
\tdevice_close_btn.focus_mode = Control.FOCUS_NONE
\tdevice_close_btn.text = "Đóng"
\tUiTheme.style_button(device_close_btn, "ghost", 12)
\tdevice_close_btn.pressed.connect(_close_device_modal)
\tfoot.add_child(device_close_btn)

func _build_overlay_ui() -> void:
\toverlay_layer = CanvasLayer.new()
\toverlay_layer.layer = 35
\toverlay_layer.visible = false
\tadd_child(overlay_layer)

\tvar bg := ColorRect.new()
\tbg.color = Color(0.043, 0.039, 0.035, 0.96)
\tbg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
\toverlay_layer.add_child(bg)

\tvar box := PanelContainer.new()
\tbox.anchor_left = 0.18
\tbox.anchor_right = 0.82
\tbox.anchor_top = 0.18
\tbox.anchor_bottom = 0.82
\tbox.add_theme_stylebox_override("panel", UiTheme.make_style(Color(0.06, 0.052, 0.046, 0.98), UiTheme.COL_GOLD, 2, 32, 26, 2))
\toverlay_layer.add_child(box)

\tvar v := VBoxContainer.new()
\tv.add_theme_constant_override("separation", 14)
\tbox.add_child(v)

\toverlay_kicker = Label.new()
\toverlay_kicker.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
\toverlay_kicker.add_theme_color_override("font_color", UiTheme.COL_GOLD)
\toverlay_kicker.add_theme_font_size_override("font_size", 12)
\tv.add_child(overlay_kicker)

\toverlay_title = Label.new()
\toverlay_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
\toverlay_title.add_theme_font_size_override("font_size", 28)
\toverlay_title.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\tv.add_child(overlay_title)

\toverlay_body = Label.new()
\toverlay_body.size_flags_vertical = Control.SIZE_EXPAND_FILL
\toverlay_body.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
\toverlay_body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
\toverlay_body.add_theme_color_override("font_color", UiTheme.COL_PAPER)
\toverlay_body.add_theme_font_size_override("font_size", 15)
\tv.add_child(overlay_body)

\tvar row := HBoxContainer.new()
\trow.alignment = BoxContainer.ALIGNMENT_CENTER
\trow.add_theme_constant_override("separation", 14)
\tv.add_child(row)

\tvar b_back := Button.new()
\tb_back.focus_mode = Control.FOCUS_NONE
\tb_back.text = "Về Màn Hình Chính"
\tUiTheme.style_button(b_back, "ghost", 13)
\tb_back.pressed.connect(_show_title)
\trow.add_child(b_back)

\toverlay_free_roam_btn = Button.new()
\toverlay_free_roam_btn.focus_mode = Control.FOCUS_NONE
\toverlay_free_roam_btn.text = "Dạo Phố Tự Do"
\toverlay_free_roam_btn.visible = false
\tUiTheme.style_button(overlay_free_roam_btn, "gold", 14)
\toverlay_free_roam_btn.pressed.connect(_on_overlay_free_roam)
\trow.add_child(overlay_free_roam_btn)

\toverlay_retry_btn = Button.new()
\toverlay_retry_btn.focus_mode = Control.FOCUS_NONE
\toverlay_retry_btn.text = "Thử Lại Từ Điểm Lưu Gần Nhất"
\tUiTheme.style_button(overlay_retry_btn, "primary", 14)
\toverlay_retry_btn.pressed.connect(_on_overlay_retry)
\trow.add_child(overlay_retry_btn)

func _bgm_for_room(rid: String) -> String:
\tif rid in ["ch3_xuat_quan", "ch3_trang_tien", "ch3_phu_kham_sai", "ch3_dem_19_8", "ch3_ba_dinh"]:
\t\treturn "anthem"
\tif bool(GameState.get_room(rid).get("isNight", true)):
\t\treturn "night"
\treturn "tense"

func _show_title() -> void:
\t_pending_ending_after_cinematic = false
\t_intro_seq_phase = "none"
\t_intro_seq_timer = 0.0
\tif title_left_col != null:
\t\ttitle_left_col.visible = true
\tif title_diorama != null and title_diorama.has_method("reset_intro"):
\t\ttitle_diorama.reset_intro()
\tif hud != null and hud.has_method("stop_heartbeat_duel"):
\t\thud.stop_heartbeat_duel()
\toverlay_layer.visible = false
\tprologue_layer.visible = false
\tdialogue.hide_dialogue(false)
\troute_map.close_map()
\tcinematic.visible = false
\tcinematic.is_open = false
\thud.close_modal()
\thud.layer = 15
\thud.visible = false
\troom_ctrl.visible = false
\troom_ctrl.set_input_blocked(true)
\troom_ctrl.set_camera_active(false)
\tif room_ctrl.fog_layer != null:
\t\troom_ctrl.fog_layer.visible = false
\tif title_load_btn != null:
\t\ttitle_load_btn.disabled = not GameState.has_any_save()
\tif title_arc_btn != null:
\t\ttitle_arc_btn.text = "→  Hồi Ức Đã Qua (%d/34 · %d/23 · %d thất bại)" % [GameState.global_secrets.size(), GameState.global_docs.size(), GameState.global_defeats]
\t_refresh_title_device_btn()
\tif chapter_history != null:
\t\tchapter_history.close_view()
\tSoundEngine.stop_bgm()
\tSoundEngine.set_ambience_mode("menu_crickets")
\ttitle_layer.visible = true
\tif not GameState.device_selected and device_layer != null:
\t\t_refresh_device_cards()
\t\tdevice_layer.visible = true

func _enter_playing() -> void:
\toverlay_layer.visible = false
\tprologue_layer.visible = false
\ttitle_layer.visible = false
\thud.layer = 15
\thud.set_chrome_visible(true)
\thud.set_encounter_open(false)
\thud.visible = true
\troom_ctrl.visible = true
\troom_ctrl.set_input_blocked(false)
\troom_ctrl.set_camera_active(true)
\troom_ctrl._update_fog()
\thud.refresh()
\tSoundEngine.set_bgm(_bgm_for_room(GameState.room_id))
\tSoundEngine.set_ambience_mode(SoundEngine.ambience_for_room(GameState.room_id))

func _start_game() -> void:
\troom_ctrl.build_room(GameState.room_id, GameState.player_pos)
\t_enter_playing()

func _unhandled_input(event: InputEvent) -> void:
\tif not (event is InputEventKey and event.pressed and not event.echo):
\t\treturn
\tvar code: Key = event.physical_keycode
\tif prologue_layer.visible and (code == KEY_ENTER or code == KEY_SPACE):
\t\t_advance_prologue()
\t\treturn
\tif device_layer != null and device_layer.visible:
\t\tif code == KEY_ESCAPE and GameState.device_selected:
\t\t\t_close_device_modal()
\t\treturn
\tif title_layer.visible:
\t\tif (not hud.is_modal_open()) and _intro_seq_phase == "none" and (code == KEY_ENTER or code == KEY_SPACE):
\t\t\tvar focus_ctrl: Control = get_viewport().gui_get_focus_owner()
\t\t\tif not (focus_ctrl is LineEdit):
\t\t\t\t_start_intro_sequence()
\t\treturn
\tif overlay_layer.visible or route_map.is_open or cinematic.is_open:
\t\treturn
\tif code == KEY_ESCAPE:
\t\tif dialogue.is_open:
\t\t\tdialogue.hide_dialogue(true)
\t\telif hud.is_modal_open():
\t\t\thud.close_modal()
\t\telse:
\t\t\thud.open_pause()
\telif not dialogue.is_open:
\t\tif code == KEY_C:
\t\t\tif hud.is_modal_open() and hud.current_modal == "archive":
\t\t\t\thud.close_modal()
\t\t\telse:
\t\t\t\thud.open_archive()
\t\telif code == KEY_I:
\t\t\tif hud.is_modal_open() and hud.current_modal == "inventory":
\t\t\t\thud.close_modal()
\t\t\telse:
\t\t\t\thud.open_inventory()
\t\telif code == KEY_M:
\t\t\tif hud.is_modal_open():
\t\t\t\thud.close_modal()
\t\t\t_on_route_map_open_view()
\t\telif code == KEY_P:
\t\t\tif hud.is_modal_open():
\t\t\t\thud.close_modal()
\t\t\telse:
\t\t\t\thud.open_pause()

func _process(delta: float) -> void:
\tif _intro_seq_phase == "zooming":
\t\t_intro_seq_timer += delta
\t\tif _intro_seq_timer >= 2.0:
\t\t\t_intro_seq_phase = "blackout"
\t\t\t_intro_seq_timer = 0.0
\t\t\tif title_diorama != null and title_diorama.has_method("set_blackout"):
\t\t\t\ttitle_diorama.set_blackout()
\t\treturn
\telif _intro_seq_phase == "blackout":
\t\t_intro_seq_timer += delta
\t\tif _intro_seq_timer >= 1.5:
\t\t\t_intro_seq_phase = "none"
\t\t\tif title_left_col != null:
\t\t\t\ttitle_left_col.visible = true
\t\t\tif title_diorama != null and title_diorama.has_method("reset_intro"):
\t\t\t\ttitle_diorama.reset_intro()
\t\t\t_start_game()
\t\t\troom_ctrl.start_intro_brighten()
\t\t\thud.show_toast("Cuối tháng 7/1945 · Gác trọ Phố Hàng Phèn — Gặp Chị Hạnh để nhận truyền đơn.")
\t\treturn
\tif hud.visible and room_ctrl.visible and (not dialogue.is_open):
\t\thud.set_prompt(room_ctrl.get_prompt_label())

func _on_door_triggered(target_room: String, spawn: Vector2) -> void:
\tvar prev_id: String = GameState.room_id
\tvar prev_ch: int = int(GameState.get_room(prev_id).get("chapter", 1))
\tvar next_ch: int = int(GameState.get_room(target_room).get("chapter", prev_ch))
\tvar interlude: Dictionary = GameState.get_transition_interlude(prev_id, target_room)
\t_on_room_change_requested(target_room, spawn)
\tif next_ch > prev_ch and chapter_history != null:
\t\t_pending_transition_args = {"from": prev_id, "to": target_room, "interlude": interlude}
\t\thud.visible = false
\t\tchapter_history.open_chapter(prev_ch)
\t\troom_ctrl.set_input_blocked(true)
\t\treturn
\troute_map.open_transition(prev_id, target_room, interlude)
\troom_ctrl.set_input_blocked(true)

func _on_room_change_requested(target_room: String, spawn: Vector2) -> void:
\tGameState.set_current_room(target_room, spawn)
\tif not title_layer.visible and not overlay_layer.visible:
\t\tGameState.auto_save_on_room_change()
\troom_ctrl.build_room(target_room, spawn)
\troom_ctrl.set_camera_active(hud.visible and not title_layer.visible)
\thud.refresh()
\tif not title_layer.visible:
\t\tSoundEngine.set_bgm(_bgm_for_room(target_room))

func _on_encounter_triggered(encounter_id: String) -> void:
\troom_ctrl.set_input_blocked(true)
\thud.set_encounter_open(true)
\tdialogue.open_encounter(encounter_id)

func _show_game_over(reason: Dictionary) -> void:
\tis_gameover_mode = true
\thud.visible = false
\tif room_ctrl.fog_layer != null:
\t\troom_ctrl.fog_layer.visible = false
\troom_ctrl.set_input_blocked(true)
\tSoundEngine.stop_bgm()
\tSoundEngine.set_ambience_mode("quiet")
\tSoundEngine.play_sfx("alert")
\toverlay_kicker.text = "LỊCH SỬ KHÔNG ĐỔI · THẤT BẠI RIÊNG CỦA NGƯỜI LIÊN LẠC"
\toverlay_title.text = str(reason.get("title", "Thất bại"))
\toverlay_body.text = "%s\\n\\nSự kiện lịch sử: %s\\n\\nGợi ý: %s" % [
\t\tstr(reason.get("detail", "")),
\t\tstr(reason.get("historicalNote", "")),
\t\tstr(reason.get("hint", ""))
\t]
\tif overlay_free_roam_btn != null:
\t\toverlay_free_roam_btn.visible = false
\t_restart_from_beginning = bool(reason.get("restartFromBeginning", false))
\toverlay_retry_btn.text = "Thực Hiện Lại Từ Đầu" if _restart_from_beginning else "Thử Lại Từ Điểm Lưu Gần Nhất"
\toverlay_layer.visible = true

func _show_ending() -> void:
\tis_gameover_mode = false
\thud.visible = false
\tif room_ctrl.fog_layer != null:
\t\troom_ctrl.fog_layer.visible = false
\troom_ctrl.set_input_blocked(true)
\tSoundEngine.set_bgm("anthem")
\tSoundEngine.set_ambience_mode("ba_dinh_solemn")
\toverlay_kicker.text = "QUẢNG TRƯỜNG BA ĐÌNH · 2/9/1945"
\toverlay_title.text = "Dòng Chảy Lịch Sử — Kết Thúc Hành Trình"
\toverlay_body.text = "Nhìn xuống bàn tay mình, vết xước nhỏ từ góc gạch lỏng gác trọ và mùi hồ dán khô dường như vẫn còn vương đâu đây.\\n\\n%s chỉ là một giọt nước giữa biển người Ba Đình sáng nay. Nhưng chính những giọt nước ấy đã làm nên làn sóng lịch sử.\\n\\nChi tiết ẩn: %d/34  ·  Tư liệu lịch sử: %d/23  ·  Lần thất bại: %d" % [
\t\tGameState.player_name,
\t\tGameState.found_secrets.size(),
\t\tGameState.unlocked_docs.size(),
\t\tGameState.total_defeats
\t]
\tif overlay_free_roam_btn != null:
\t\toverlay_free_roam_btn.visible = true
\toverlay_retry_btn.text = "Chơi Lại Từ Đầu"
\toverlay_layer.visible = true
`;
}

function buildReadmeGodot(): string {
  return [
    'NGỌN LỬA DƯỚI TRO TÀN (HÀ NỘI, 1945) — DỰ ÁN GODOT 4.7 HOÀN CHỈNH (1:1 BẢN WEB)',
    '================================================================================',
    '',
    'CÁCH MỞ ĐÚNG CÁCH (TRÁNH LỖI "failed extraction from package"):',
    '1. Giải nén (Extract All / WinRAR / 7-Zip) file .zip này ra một thư mục thường.',
    '   Ví dụ: D:/Games/NgonLuaDuoiTroTan/',
    '   (KHÔNG kéo thả file .zip trực tiếp vào nút Import của Godot!)',
    '2. Mở Godot 4.7 (tương thích Godot 4.3 – 4.7).',
    '3. Ở màn hình Project Manager, bấm nút "Import".',
    '4. Chọn file project.godot trong thư mục vừa giải nén -> bấm "Import & Edit".',
    '5. Chờ vài giây để Godot tự import toàn bộ texture PNG/SVG/JPG trong assets/.',
    '6. Bấm F5 để chơi toàn bộ game, hoặc mở scenes/map_01..15_*.tscn rồi bấm F6 để test riêng từng bản đồ.',
    '',
    'ĐIỀU KHIỂN TRONG GAME:',
    '- WASD / Mũi tên      : Di chuyển',
    '- Shift               : Chạy nhanh (tối đa 3s; hồi 5s khi cạn / 3s khi còn; không hao khi đứng yên)',
    '- Ctrl                : Rón rén êm ái',
    '- Q                   : Im lặng đứng yên (đèn pin lính canh không phát hiện)',
    '- Space (đứng yên)    : Nín thở trong bóng tối (bị soi 0.5s sẽ vào màn giữ nhịp tim)',
    '- Q / E (hoặc Chuột)  : Nhấn đúng nhịp tim trái/phải khi bị soi đèn; hụt sẽ thực hiện lại từ đầu',
    '- Click / E / Z/Enter : Tương tác NPC, cửa, cửa mật, vật đánh lạc hướng, điểm lưu, dán truyền đơn',
    '- Esc (hoặc M/C/I)    : Tạm dừng (Lộ trình, Ký ức, Túi vải, Lưu 3 ô)',
    '',
    'CẤU TRÚC THƯ MỤC:',
    '- project.godot       : Cấu hình dự án Godot 4.7 (config_version=5)',
    '- scenes/main.tscn    : Màn hình chính động, Mở đầu, HUD, Hội thoại, Lộ trình, 3 Cắt cảnh, Tổng kết lịch sử chương, Kết thúc 2/9',
    '- scenes/map_01..15   : 15 scene bản đồ độc lập (chạy trực tiếp bằng F6)',
    '- scripts/*.gd        : 14 script GDScript (UiTheme, GameState, SoundEngine, Player, Guard, AmbientNpc, TitleDiorama, RouteMapUI, CinematicUI, ChapterHistoryUI, DialogueUI, HudUI, RoomController, Main)',
    '- data/*.json         : Toàn bộ dữ liệu gốc 15 bản đồ, hội thoại, tư liệu & vật phẩm',
    '- assets/*            : Trọn bộ texture PNG/SVG/JPG (maps, characters, objects, portraits, items, tiles, history)',
  ].join('\n');
}

export interface GodotProjectManifest {
  rootFiles: string[];
  scripts: string[];
  scenes: string[];
  data: string[];
}

export function listGodotProjectManifest(): GodotProjectManifest {
  return {
    rootFiles: ['project.godot', 'README_GODOT.txt'],
    scripts: [
      'scripts/ui_theme.gd',
      'scripts/game_state.gd',
      'scripts/sound_engine.gd',
      'scripts/player.gd',
      'scripts/guard.gd',
      'scripts/ambient_npc.gd',
      'scripts/title_diorama.gd',
      'scripts/route_map_ui.gd',
      'scripts/cinematic_ui.gd',
      'scripts/chapter_history_ui.gd',
      'scripts/dialogue_ui.gd',
      'scripts/hud_ui.gd',
      'scripts/room_controller.gd',
      'scripts/main.gd',
    ],
    scenes: [
      'scenes/main.tscn',
      ...ROOM_ORDER.map(
        (id, idx) => `scenes/map_${String(idx + 1).padStart(2, '0')}_${id}.tscn`
      ),
    ],
    data: ['data/rooms.json', 'data/encounters.json', 'data/archive.json'],
  };
}

export function buildGodotProjectTextFiles(): Record<string, string> {
  const files: Record<string, string> = {
    'project.godot': buildProjectGodot(),
    'README_GODOT.txt': buildReadmeGodot(),
    'scripts/ui_theme.gd': buildUiThemeGd(),
    'scripts/game_state.gd': buildGameStateGd(),
    'scripts/sound_engine.gd': buildSoundEngineGd(),
    'scripts/player.gd': buildPlayerGd(),
    'scripts/guard.gd': buildGuardGd(),
    'scripts/ambient_npc.gd': buildAmbientNpcGd(),
    'scripts/title_diorama.gd': buildTitleDioramaGd(),
    'scripts/route_map_ui.gd': buildRouteMapUiGd(),
    'scripts/cinematic_ui.gd': buildCinematicUiGd(),
    'scripts/chapter_history_ui.gd': buildChapterHistoryUiGd(),
    'scripts/dialogue_ui.gd': buildDialogueUiGd(),
    'scripts/hud_ui.gd': buildHudUiGd(),
    'scripts/room_controller.gd': buildRoomControllerGd(),
    'scripts/main.gd': buildMainGd(),
    'scenes/main.tscn': buildMainTscn(),
    'data/rooms.json': JSON.stringify(ROOMS, null, 2),
    'data/encounters.json': JSON.stringify(ENCOUNTERS, null, 2),
    'data/archive.json': JSON.stringify(
      {
        docs: ARCHIVE_DOCS,
        secrets: HIDDEN_SECRETS,
        inventory: INVENTORY_CATALOG,
      },
      null,
      2
    ),
  };

  for (let i = 0; i < ROOM_ORDER.length; i++) {
    const id = ROOM_ORDER[i];
    const room = ROOMS[id];
    files[`scenes/map_${String(i + 1).padStart(2, '0')}_${id}.tscn`] = buildRoomTscn(id, room.title);
  }

  return files;
}

export async function exportGodotProjectZip(options: {
  gameState: GameStateSnapshot;
  onProgress?: (done: number, total: number, label: string) => void;
}): Promise<{ blob: Blob; filename: string; fileCount: number }> {
  const { gameState, onProgress } = options;
  const zip = new JSZip();
  const textFiles = buildGodotProjectTextFiles();
  const textEntries = Object.entries(textFiles);
  const metaCount = textEntries.length;
  const approxTexCount = 15 + 17 + 35 + 16 + 9 + 7;
  const total = metaCount + approxTexCount;

  // Explicitly create directory entries so Godot Project Manager ZIP importer never trips
  const createdDirs = new Set<string>();
  const ensureDir = (filePath: string) => {
    const parts = filePath.split('/');
    for (let i = 1; i < parts.length; i++) {
      const dir = parts.slice(0, i).join('/');
      if (!createdDirs.has(dir)) {
        createdDirs.add(dir);
        zip.folder(dir);
      }
    }
  };

  let fileCount = 0;
  for (const [path, content] of textEntries) {
    ensureDir(path);
    zip.file(path, content, { createFolders: true });
    fileCount += 1;
  }

  onProgress?.(metaCount, total, 'Đã tạo GDScript (14 script chuẩn 4.7), 16 scene và dữ liệu JSON...');
  await new Promise<void>((r) => window.setTimeout(r, 0));

  for (const dir of [
    'assets',
    'assets/maps',
    'assets/characters',
    'assets/objects',
    'assets/portraits',
    'assets/items',
    'assets/tiles',
    'assets/history',
  ]) {
    if (!createdDirs.has(dir)) {
      createdDirs.add(dir);
      zip.folder(dir);
    }
  }

  for (const fname of HISTORY_IMAGE_FILES) {
    try {
      const resp = await fetch(`/assets/history/${fname}`);
      if (resp.ok) {
        const buf = await resp.arrayBuffer();
        zip.file(`assets/history/${fname}`, buf, { createFolders: true });
        fileCount += 1;
      }
    } catch {
      // Skip if unavailable offline
    }
  }

  const { fileCount: texCount } = await addAllTexturesToZip({
    zip,
    gameState,
    basePath: 'assets',
    onProgress,
    totalOverride: total,
    startDone: metaCount,
  });
  fileCount += texCount;

  onProgress?.(total, total, 'Đang nén dự án Godot 4.7 (.zip)...');
  await new Promise<void>((r) => window.setTimeout(r, 0));

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
    platform: 'UNIX',
  });

  return { blob, filename: GODOT_PROJECT_FILENAME, fileCount };
}
