"""Render the static poster and three transparent layers in Blender Cycles."""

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
scene.view_settings.view_transform = 'Standard'
scene.cycles.max_bounces = 3
scene.cycles.diffuse_bounces = scene.cycles.glossy_bounces = 2
scene.cycles.use_denoising = False
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = .018
scene.cycles.sample_clamp_indirect = 3.0


def add(name, data):
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    return obj


def aim(obj, position, target=(0, 0, 0)):
    obj.location = position
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def setup_studio():
    scene.world = bpy.data.worlds.new('Ambient')
    scene.world.use_nodes = True
    ambient = scene.world.node_tree.nodes['Background']
    ambient.inputs[0].default_value = (.76, .87, 1, 1)
    ambient.inputs[1].default_value = .56

    camera = add('Camera', bpy.data.cameras.new('Camera'))
    aim(camera, (10, -24, 17), (0, 0, .7))
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 21
    scene.camera = camera

    sun = add('Sun', bpy.data.lights.new('Sun', 'SUN'))
    aim(sun, (-6, -8, 14))
    sun.data.energy = 2.42
    sun.data.color = (1, .86, .65)
    sun.data.angle = math.radians(12)

    rim = add('Rim', bpy.data.lights.new('Rim', 'AREA'))
    aim(rim, (4, 8, 12))
    rim.data.energy = 950
    rim.data.color = (1, .98, .87)
    rim.data.shape = 'DISK'
    rim.data.size = 12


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
    shader.inputs['Specular IOR Level'].default_value = .31
    shader.inputs['Alpha'].default_value = entry['opacity']
    color = nodes.new('ShaderNodeVertexColor')
    color.layer_name = 'Col'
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
    return add(file, mesh), entry['layer']


def render(layer, samples, bounds=None):
    # Hidden background objects still bounce light into the van. Neither
    # van nor steam should cast a permanent shadow on the base image.
    for obj, group in parts:
        obj.hide_render = group in ('poster', 'van') and group != layer
        obj.visible_camera = layer in ('base', 'poster') or group == layer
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


setup_studio()
parts = [import_batch(batch) for batch in json.loads(Path('scene.json').read_text())]
render('van', 96, (700, 475, 980, 740))
render('front', 32, (220, 390, 1420, 880))
render('base', 128)
render('poster', 128)
