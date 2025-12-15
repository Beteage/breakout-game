extends Node

# Persistent Data
var player_stats = {
	"health": 100,
	"max_health": 100,
	"stamina": 100,
	"max_stamina": 100,
	"skills": {
		"lockpicking": 0,
		"persuasion": 0,
		"stealth": 0,
		"combat": 0
	}
}

var inventory = {
	"items": [], # Array of item dicts
	"capacity": 50.0,
	"current_weight": 0.0
}

var suspicion_meter: float = 0.0
var max_suspicion: float = 100.0

var reputation = {
	"guards": 0,
	"gang_leaders": 0,
	"general_pop": 0,
	"underground": 0
}

var quest_progress = {
	"active": [],
	"completed": [],
	"failed": []
}

var unlocked_story_beats = []
var unlocked_prison_areas = ["cellblock"]

# File path for saving
const SAVE_FILE_PATH = "user://savegame.json"

func _ready():
	process_mode = Node.PROCESS_MODE_ALWAYS

func _process(delta):
	# Suspicion decay
	if suspicion_meter > 0:
		modify_suspicion(-2.0 * delta)

# --- Stats ---
func modify_health(amount: int):
	player_stats.health = clamp(player_stats.health + amount, 0, player_stats.max_health)
	EventBus.player_stats_changed.emit(player_stats)

func modify_stamina(amount: int):
	player_stats.stamina = clamp(player_stats.stamina + amount, 0, player_stats.max_stamina)
	EventBus.player_stats_changed.emit(player_stats)

# --- Suspicion ---
func modify_suspicion(amount: float):
	suspicion_meter = clamp(suspicion_meter + amount, 0.0, max_suspicion)
	EventBus.suspicion_changed.emit(suspicion_meter)

# --- Inventory ---
func add_item(item_id: String) -> bool:
	# Load item data from file or cache (skipping cache complexity for now, reading json direct is slow but fine for prototype)
	# Better to cache items on ready.
	var item_db = load_item_database()
	if not item_db.has(item_id):
		print("Item not found: ", item_id)
		return false
		
	var item_data = item_db[item_id]
	item_data["id"] = item_id # Ensure ID is in data
	
	if inventory.current_weight + item_data.get("weight", 0) <= inventory.capacity:
		inventory.items.append(item_data)
		inventory.current_weight += item_data.get("weight", 0)
		EventBus.inventory_updated.emit(inventory)
		print("Added item: ", item_id)
		
		# Quest progress check
		if item_id == "shiv":
			QuestManager.update_quest_progress("find_weapon", "has_shiv", 1)
		
		return true
	print("Inventory full!")
	return false

func has_item(item_id: String) -> bool:
	for item in inventory.items:
		if item.get("id") == item_id:
			return true
	return false

func load_item_database() -> Dictionary:
	var file = FileAccess.open("res://data/items.json", FileAccess.READ)
	if file:
		var json = JSON.new()
		if json.parse(file.get_as_text()) == OK:
			return json.get_data()
	return {}

# --- Save/Load ---
func save_game():
	var save_data = {
		"player_stats": player_stats,
		"inventory": inventory,
		"suspicion_meter": suspicion_meter,
		"reputation": reputation,
		"quest_progress": quest_progress,
		"unlocked_story_beats": unlocked_story_beats,
		"unlocked_prison_areas": unlocked_prison_areas
	}
	var file = FileAccess.open(SAVE_FILE_PATH, FileAccess.WRITE)
	if file:
		file.store_string(JSON.stringify(save_data))
		print("Game Saved")

func load_game():
	if not FileAccess.file_exists(SAVE_FILE_PATH):
		return # No save file
	
	var file = FileAccess.open(SAVE_FILE_PATH, FileAccess.READ)
	if file:
		var json_string = file.get_as_text()
		var json = JSON.new()
		var parse_result = json.parse(json_string)
		if parse_result == OK:
			var data = json.get_data()
			player_stats = data.get("player_stats", player_stats)
			inventory = data.get("inventory", inventory)
			suspicion_meter = data.get("suspicion_meter", suspicion_meter)
			reputation = data.get("reputation", reputation)
			quest_progress = data.get("quest_progress", quest_progress)
			unlocked_story_beats = data.get("unlocked_story_beats", unlocked_story_beats)
			unlocked_prison_areas = data.get("unlocked_prison_areas", unlocked_prison_areas)
			
			# Notify listeners of loaded state
			EventBus.player_stats_changed.emit(player_stats)
			EventBus.suspicion_changed.emit(suspicion_meter)
			EventBus.inventory_updated.emit(inventory)
			print("Game Loaded")
		else:
			print("JSON Parse Error: ", json.get_error_message())
