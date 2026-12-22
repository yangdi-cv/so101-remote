import * as THREE from "three";
import {STLLoader} from "./vendor/STLLoader.js";
const vector = (text, fallback = "0 0 0") => new THREE.Vector3(...(text || fallback).trim().split(/\s+/).map(Number));
const origin = (node, group) => {
  const originNode = node.querySelector(":scope > origin");
  group.position.copy(vector(originNode?.getAttribute("xyz")));
  const rpy = vector(originNode?.getAttribute("rpy"));
  group.rotation.set(rpy.x, rpy.y, rpy.z, "ZYX");
};

export async function build(scene){
  const loader = new STLLoader();
  const geometries = new Map();
  const hardware = new THREE.MeshStandardMaterial({ color: 0x181a1e, roughness: .58 });
  const cableMaterial = new THREE.MeshStandardMaterial({ color: 0x111215, roughness: .88 });
  const cableGeometry = new THREE.CylinderGeometry(.0025, .0025, 1, 8);

  async function loadArm(arm) {
    const response = await fetch("./model/" + arm.file);
    if (!response.ok) throw new Error("SO101 URDF 无法加载");
    const urdf = new DOMParser().parseFromString(await response.text(), "application/xml");
    const links = new Map();
    const joints = new Map();
    const plastic = new THREE.MeshStandardMaterial({ color: arm.color, roughness: .78 });
    const pending = [];
    for (const link of urdf.querySelectorAll("robot > link")) {
      const group = new THREE.Group();
      links.set(link.getAttribute("name"), group);
      for (const visual of link.querySelectorAll(":scope > visual")) {
        const mesh = visual.querySelector("geometry > mesh");
        if (!mesh) continue;
        const file = mesh.getAttribute("filename");
        if (!geometries.has(file)) geometries.set(file, loader.loadAsync("./model/" + file));
        pending.push(geometries.get(file).then(geometry => {
          const body = new THREE.Mesh(geometry, file.includes("sts3215") ? hardware : plastic);
          origin(visual, body);
          body.scale.copy(vector(mesh.getAttribute("scale"), "1 1 1"));
          group.add(body);
        }));
      }
    }
    for (const node of urdf.querySelectorAll("robot > joint")) {
      const parent = links.get(node.querySelector("parent").getAttribute("link"));
      const child = links.get(node.querySelector("child").getAttribute("link"));
      const pivot = new THREE.Group();
      const moving = new THREE.Group();
      origin(node, pivot);
      parent.add(pivot);
      pivot.add(moving);
      moving.add(child);
      if (node.getAttribute("type") !== "fixed") {
        const limit = node.querySelector("limit");
        joints.set(node.getAttribute("name"), {
          moving, axis: vector(node.querySelector("axis").getAttribute("xyz")).normalize(),
          lower: Number(limit.getAttribute("lower")), upper: Number(limit.getAttribute("upper"))
        });
      }
    }
    await Promise.all(pending);
    const base = links.get("base_link");
    base.position.x = arm.x;
    scene.add(base);

    // A visual representation of the wire bundle, attached to the moving link frames.
    const cable = new THREE.Group();
    scene.add(cable);
    const anchors = ["base_link", "shoulder_link", "upper_arm_link", "lower_arm_link", "wrist_link", "gripper_link"];
    const segments = anchors.slice(1).map(() => {
      const segment = new THREE.Mesh(cableGeometry, cableMaterial);
      cable.add(segment);
      return segment;
    });
    function updateCable() {
      base.updateMatrixWorld(true);
      const points = anchors.map(name => links.get(name).localToWorld(new THREE.Vector3(0, .024, 0)));
      for (const [i, segment] of segments.entries()) {
        const direction = points[i + 1].clone().sub(points[i]);
        segment.position.copy(points[i]).lerp(points[i + 1], .5);
        segment.scale.y = direction.length();
        if (segment.scale.y > 0) segment.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
      }
    }
    return { joints, updateCable };
  }
return loadArm({color:0xf3f1e9,file:"so101_new_calib.urdf",x:0});}
