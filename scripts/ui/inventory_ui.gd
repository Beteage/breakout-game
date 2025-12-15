extends Control

@onready var grid = $Panel/GridContainer
@onready var weight_label = $Panel/WeightLabel

func _ready():
	visible = false
	EventBus.inventory_updated.connect(_on_inventory_updated)

func _input(event):
	if event.is_action_pressed("inventory_toggle") or (visible and event.is_action_pressed("ui_cancel")): # Define 'I' in input map later, Assume 'I' or generic
		visible = not visible
		if visible:
			refresh_inventory()

func _on_inventory_updated(inventory):
	if visible:
		refresh_inventory()

func refresh_inventory():
	# Update weight text
	weight_label.text = "Weight: %.1f / %.1f" % [GameState.inventory.current_weight, GameState.inventory.capacity]
	
	# Clear grid
	for child in grid.get_children():
		child.queue_free()
	
	# Populate grid
	for item in GameState.inventory.items:
		var slot = Button.new()
		slot.text = item.get("name", "Item") + "\n" + str(item.get("weight", 0)) + "kg"
		slot.custom_minimum_size = Vector2(100, 100)
		slot.clip_text = true
		
		# Check if consumable
		if item.get("type") == "consumable":
			slot.connect("pressed", Callable(self, "_on_item_used").bind(item))
		
		grid.add_child(slot)

func _on_item_used(item):
	var effect = item.get("effect", {})
	if effect.has("health"):
		GameState.modify_health(effect.health)
		print("Used ", item.get("name"), " - Restored ", effect.health, " health")
		# Remove from inventory
		GameState.inventory.items.erase(item)
		GameState.inventory.current_weight -= item.get("weight", 0)
		EventBus.inventory_updated.emit(GameState.inventory)
		refresh_inventory()
