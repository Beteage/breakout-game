extends CharacterBody2D

class_name NPCBase

@export var npc_id: String = "npc_generic"
@export var npc_name: String = "Prisoner"
@export var use_ai_dialogue: bool = false

func interact(player):
	print("Interacting with ", npc_name)
	DialogueManager.start_dialogue(npc_id, use_ai_dialogue, npc_name)
