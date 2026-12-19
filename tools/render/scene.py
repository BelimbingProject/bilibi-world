"""Render the poster, exterior layers and factory interior in Blender Cycles."""

import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector
import numpy as np

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.render.film_transparent = True
scene.render.resolution_x = 1680
scene.render.resolution_y = 1200
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = .37
scene.cycles.max_bounces = 3
scene.cycles.diffuse_bounces = scene.cycles.glossy_bounces = 2
scene.cycles.use_denoising = False
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = .045
scene.cycles.sample_clamp_indirect = 3.0


def add(name, data):
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    return obj


def aim(obj, position, target=(0, 0, 0)):
    obj.location = position
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


# Camera and lights use Three.js coordinates local to the factory.
FACTORY_Z = -4.4
EYE = (1.26, .504, 1.692)
TARGET = (-.4, .474, 1.071)
FOV = 60


def local(point):
    x, y, z = point
    return x, -(z + FACTORY_Z), y


def setup_studio():
    scene.world = bpy.data.worlds.new('Ambient')
    scene.world.use_nodes = True
    ambient = scene.world.node_tree.nodes['Background']
    ambient.inputs[0].default_value = (.55, .75, 1, 1)
    ambient.inputs[1].default_value = .66

    camera = add('Camera', bpy.data.cameras.new('Camera'))
    aim(camera, (10, -24, 17), (0, 0, .7))
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 21
    scene.camera = camera

    sun = add('Sun', bpy.data.lights.new('Sun', 'SUN'))
    aim(sun, (-9, -6, 8.6))
    sun.data.energy = 5.9
    sun.data.color = (1, .79, .55)
    sun.data.angle = math.radians(1.8)

    # Large diffuse ceiling lights illuminate the line inside the shell.
    for z in (-.94, .09, 1.11, 2.18):
        panel = add('Panel', bpy.data.lights.new('Panel', 'AREA'))
        panel.location = local((0, 1.925, z))
        panel.data.shape = 'RECTANGLE'
        panel.data.size = 6.12
        panel.data.size_y = .18
        panel.data.color = (.94, .98, 1)
        panel.data.energy = 24


def weather(nodes, link, shader, color, maple):
    # World coordinates keep the grain size constant across walls and roads.
    position = nodes.new('ShaderNodeNewGeometry').outputs['Position']
    if maple:
        grain = nodes.new('ShaderNodeVectorMath')
        grain.operation = 'MULTIPLY'
        grain.inputs[1].default_value = (1.5, 24, 20)
        link(position, grain.inputs[0])
        position = grain.outputs['Vector']
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 12
    noise.inputs['Detail'].default_value = 4
    noise.inputs['Roughness'].default_value = .7
    link(position, noise.inputs['Vector'])
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .23
    bump.inputs['Distance'].default_value = .00012 if maple else .012
    link(noise.outputs['Fac'], bump.inputs['Height'])
    link(bump.outputs['Normal'], shader.inputs['Normal'])
    mix = nodes.new('ShaderNodeMixRGB')
    mix.blend_type = 'MULTIPLY'
    mix.inputs[0].default_value = .48 if maple else .36
    link(color.outputs[0], mix.inputs[1])
    link(noise.outputs['Fac'], mix.inputs[2])
    return mix


def import_batch(entry):
    file = entry['file']
    raw = np.fromfile(file, dtype=np.float32).reshape(-1, 11)
    n = len(raw)
    mesh = bpy.data.meshes.new(file)
    mesh.vertices.add(n)
    mesh.vertices.foreach_set('co', raw[:, :3].ravel())
    mesh.loops.add(n)
    mesh.loops.foreach_set('vertex_index', np.arange(n, dtype=np.int32))
    mesh.polygons.add(n // 3)
    mesh.polygons.foreach_set('loop_start', np.arange(0, n, 3, dtype=np.int32))
    mesh.polygons.foreach_set('use_smooth', np.ones(n // 3, dtype=np.bool_))
    mesh.update(calc_edges=True)
    mesh.normals_split_custom_set_from_vertices(raw[:, 3:6].tolist())
    colors = mesh.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    rgba = np.column_stack((raw[:, 6:9], np.ones(n, dtype=np.float32)))
    colors.data.foreach_set('color', rgba.ravel())

    mat = bpy.data.materials.new(file)
    mesh.materials.append(mat)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    link = mat.node_tree.links.new
    shader = nodes['Principled BSDF']
    shader.inputs['Metallic'].default_value = entry['metalness']
    shader.inputs['Roughness'].default_value = entry['roughness']
    shader.inputs['Specular IOR Level'].default_value = .42
    shader.inputs['Alpha'].default_value = entry['opacity']
    color = nodes.new('ShaderNodeVertexColor')
    color.layer_name = 'Col'
    if entry['weather'] or entry['maple']:
        color = weather(nodes, link, shader, color, entry['maple'])
    if 'emission' in entry:
        shader.inputs['Emission Color'].default_value = (*entry['emission'], 1)
        shader.inputs['Emission Strength'].default_value = 1
    if 'map' in entry:
        uv = mesh.uv_layers.new(name='UVMap')
        uv.data.foreach_set('uv', raw[:, 9:11].ravel())
        tex = nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(str(Path(entry['map'] + '.png').resolve()))
        link(tex.outputs[1], shader.inputs['Alpha'])
        multiply = nodes.new('ShaderNodeMixRGB')
        multiply.blend_type = 'MULTIPLY'
        multiply.inputs[0].default_value = 1
        link(tex.outputs[0], multiply.inputs[1])
        link(color.outputs[0], multiply.inputs[2])
        color = multiply
    link(color.outputs[0], shader.inputs['Base Color'])
    return add(file, mesh), entry['layer'], entry['shell'], entry.get('motion')


def render(layer, samples, bounds=None):
    # For the van and occlusion mask, hide the surroundings only from
    # camera rays. For the cutaway, let daylight enter through the open roof.
    for obj, group, shell, motion in parts:
        vehicle = group in ('poster', 'van')
        obj.hide_render = (vehicle and group != layer) or (shell and layer == 'cutaway')
        obj.visible_camera = layer not in ('front', 'van') or group == layer
    scene.render.filepath = str(Path(layer + '.png').resolve())
    scene.cycles.samples = 2 if '--draft' in sys.argv else samples
    scene.render.use_border = bool(bounds)
    if bounds:
        left, top, right, bottom = bounds
        scene.render.use_crop_to_border = False
        scene.render.border_min_x = left / scene.render.resolution_x
        scene.render.border_max_x = right / scene.render.resolution_x
        scene.render.border_min_y = 1 - bottom / scene.render.resolution_y
        scene.render.border_max_y = 1 - top / scene.render.resolution_y
    bpy.ops.render.render(write_still=True)


def setup_desk():
    # Head-on view, in metres. The screen centre stays at the origin so
    # the HTML screen can be superimposed without perspective correction.
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1200
    scene.world = bpy.data.worlds.new('Window')
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes['Background']
    sky.inputs[0].default_value = (.62, .79, 1, 1)
    sky.inputs[1].default_value = .52
    camera = add('Camera', bpy.data.cameras.new('Camera'))
    aim(camera, (0, -1, 0))
    camera.data.angle = math.radians(60)
    camera.data.clip_start = .01
    scene.camera = camera
    for name, position, size, watts, color in [
        ('Daylight', (-1.16, -.64, .74), .78, 17, (1, .82, .61)),
        ('Fill', (.93, -.42, .52), 1.14, 5.95, (.75, .85, 1)),
    ]:
        lamp = add(name, bpy.data.lights.new(name, 'AREA'))
        aim(lamp, position)
        lamp.data.shape = 'DISK'
        lamp.data.size = size
        lamp.data.energy = watts
        lamp.data.color = color


desk = '--desk' in sys.argv
if desk:
    setup_desk()
else:
    setup_studio()
parts = [import_batch(batch) for batch in json.loads(Path('scene.json').read_text())]
if desk:
    render('desk', 24)
elif '--interior' not in sys.argv:
    render('van', 24, (700, 475, 980, 740))
    render('front', 8, (220, 390, 1420, 880))
    render('base', 24)
    render('cutaway', 24)
    render('poster', 24)
if not desk and '--exterior' not in sys.argv:
    camera = scene.camera
    camera.data.type = 'PERSP'
    camera.data.angle = math.radians(FOV)
    camera.data.clip_start = .01
    aim(camera, local(EYE), local(TARGET))
    # The closed hall has no direct sunlight. A broad, warm fill from
    # the glazing complements the cooler strips above the conveyor.
    bpy.data.objects['Sun'].hide_render = True
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0
    scene.view_settings.exposure = .77
    scene.cycles.diffuse_bounces = 1
    scene.cycles.max_bounces = 2
    scene.cycles.sample_clamp_indirect = 1.2
    key = add('Fill', bpy.data.lights.new('Fill', 'AREA'))
    aim(key, local((-.3, 1.4, 2.63)), local((-.4, .4, .96)))
    key.data.shape = 'RECTANGLE'
    key.data.size = 4.1
    key.data.size_y = .83
    key.data.energy = 52
    key.data.color = (1, .95, .87)
    camera.data.dof.use_dof = True
    camera.data.dof.focus_distance = 1.03
    camera.data.dof.aperture_fstop = 3.2
    render('interior', 24)
    scene.render.use_persistent_data = True
    for i in range(12):
        for obj, _, _, motion in parts:
            if motion:
                obj.location = motion[i]
        render(f'line{i:02}', 12, (420, 420, 1680, 1080))
