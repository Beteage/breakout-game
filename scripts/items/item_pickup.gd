extends Area2D

@export var item_id: String = "apple"

func _ready():
	add_to_group("item_pickup")
	# Optional: Update sprite based on item_id if we had assets

func interact(player):
	print("Picking up ", item_id)
	if GameState.add_item(item_id):
		queue_free()
