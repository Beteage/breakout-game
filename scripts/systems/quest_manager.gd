extends Node

var quest_data = {}
var active_quests = []
var completed_quests = []

func _ready():
	load_quest_data()

func load_quest_data():
	var file = FileAccess.open("res://data/quests.json", FileAccess.READ)
	if file:
		var json = JSON.new()
		if json.parse(file.get_as_text()) == OK:
			quest_data = json.get_data()
			print("Quest data loaded successfully.")
		else:
			push_error("Failed to parse quests.json")
	else:
		push_error("quests.json not found!")

func start_quest(quest_id: String):
	if quest_data.has(quest_id):
		var quest = quest_data[quest_id].duplicate(true)
		quest["id"] = quest_id
		quest["status"] = "active"
		quest["progress"] = {}
		active_quests.append(quest)
		EventBus.quest_accepted.emit(quest_id)
		print("Quest started: ", quest.get("title", quest_id))
		update_quest_display()
	else:
		print("Quest not found: ", quest_id)

func update_quest_progress(quest_id: String, objective_key: String, value):
	for quest in active_quests:
		if quest.get("id") == quest_id:
			quest.progress[objective_key] = value
			
			# Check completion
			if check_quest_complete(quest):
				complete_quest(quest_id)
			else:
				update_quest_display()
			return

func check_quest_complete(quest: Dictionary) -> bool:
	var objectives = quest.get("objectives", {})
	for key in objectives.keys():
		var required_value = objectives[key]
		var current_value = quest.progress.get(key, 0)
		if current_value < required_value:
			return false
	return true

func complete_quest(quest_id: String):
	for i in range(active_quests.size()):
		if active_quests[i].get("id") == quest_id:
			var quest = active_quests[i]
			active_quests.remove_at(i)
			completed_quests.append(quest)
			
			# Give rewards
			var rewards = quest.get("rewards", {})
			if rewards.has("reputation"):
				for faction in rewards.reputation.keys():
					# Faction system integration later
					pass
			
			EventBus.quest_completed.emit(quest_id)
			print("Quest completed: ", quest.get("title", quest_id))
			update_quest_display()
			return

func update_quest_display():
	# Signal to HUD to refresh quest tracker
	if active_quests.size() > 0:
		EventBus.emit_signal("quest_updated", active_quests[0])
	else:
		EventBus.emit_signal("quest_updated", null)
