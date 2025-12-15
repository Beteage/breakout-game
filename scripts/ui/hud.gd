extends Control

@onready var health_bar = $MarginContainer/VBoxContainer/HealthBar
@onready var stamina_bar = $MarginContainer/VBoxContainer/StaminaBar
@onready var suspicion_bar = $MarginContainer/VBoxContainer/SuspicionBar
@onready var suspicion_label = $MarginContainer/VBoxContainer/SuspicionBar/Label
@onready var objective_label = $MarginContainer/VBoxContainer/ObjectiveLabel

var current_quest = null

func _ready():
	# Connect to signals
	EventBus.player_stats_changed.connect(_on_player_stats_changed)
	EventBus.suspicion_changed.connect(_on_suspicion_changed)
	EventBus.quest_updated.connect(_on_quest_updated)
	
	# access safely if GameState isn't fully ready yet, though autoloads handle this
	call_deferred("initialize_ui")

func initialize_ui():
	update_health(GameState.player_stats.health, GameState.player_stats.max_health)
	update_stamina(GameState.player_stats.stamina, GameState.player_stats.max_stamina)
	update_suspicion(GameState.suspicion_meter)

func _on_player_stats_changed(stats):
	update_health(stats.health, stats.max_health)
	update_stamina(stats.stamina, stats.max_stamina)

func _on_suspicion_changed(value):
	update_suspicion(value)

func update_health(value, max_value):
	health_bar.max_value = max_value
	health_bar.value = value

func update_stamina(value, max_value):
	stamina_bar.max_value = max_value
	stamina_bar.value = value

func update_suspicion(value):
	suspicion_bar.value = value
	if value < 30:
		suspicion_bar.modulate = Color(0, 1, 0) # Green
		suspicion_label.text = "Suspicion: Low"
	elif value < 60:
		suspicion_bar.modulate = Color(1, 0.6, 0) # Orange
		suspicion_label.text = "Suspicion: Cautious"
	else:
		suspicion_bar.modulate = Color(1, 0, 0) # Red
		suspicion_label.text = "Suspicion: ALERT"

func _on_quest_updated(quest_data):
	current_quest = quest_data
	if current_quest:
		objective_label.text = "Quest: " + current_quest.get("title", "Unknown")
	else:
		objective_label.text = "No active quest"
