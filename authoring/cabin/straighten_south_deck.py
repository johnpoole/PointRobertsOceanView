"""Issue #42: one-time straightening of the upper south deck.

The owner says its edge is parallel to the cabin wall. The September source drew it
widening toward the water. The deck, rails, framing and clearance are rebuilt by
refine_upper_deck.py, which holds the depth.

blender --background authoring/cabin/cabin.blend --python-exit-code 1 \
    --python authoring/cabin/straighten_south_deck.py
"""
import bpy, runpy
from pathlib import Path

scene = bpy.context.scene
if scene.get('south_deck_parallel_42'):
    raise RuntimeError('straighten_south_deck.py is already applied; edit the saved cabin.blend')
scene['south_deck_parallel_42'] = True
runpy.run_path(str(Path(__file__).with_name('refine_upper_deck.py')), init_globals={'STRAIGHT_SOUTH_DECK_42': True})
