extends Node

# Player Signals
signal player_stats_changed(new_stats)
signal inventory_updated(inventory_data)
signal player_detected(location)

# Game State Signals
signal suspicion_changed(new_value)
signal game_paused
signal game_resumed
signal game_over(reason)

# Quest & Dialogue Signals
signal quest_accepted(quest_id)
signal quest_completed(quest_id)
signal quest_failed(quest_id)
signal quest_updated(quest_data)
signal dialogue_started(npc_id)
signal dialogue_updated(node_data)
signal dialogue_ended(npc_id)

# Faction Signals
signal reputation_changed(faction_id, new_value)
