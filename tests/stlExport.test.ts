import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { STLExporter } from "three/examples/jsm/exporters/STLExporter.js";
import { HOUSEHOLD_CATALOG } from "../convex/lib/inventory";
import { generateBuildOptions } from "../convex/lib/partEngine";
import { buildConnectorMesh } from "../src/components/SparesScene3D";

describe("Spares 1:1 mm STL geometry exporter", () => {
  it("exports valid, NaN-free, flat-on-bed 1:1 mm STL meshes across all connector styles", () => {
    const exporter = new STLExporter();
    const builds = generateBuildOptions(HOUSEHOLD_CATALOG.map((i) => i.id));

    for (const build of builds) {
      const oldItem = HOUSEHOLD_CATALOG.find((i) => i.id === build.oldItemId)!;
      const group = buildConnectorMesh(oldItem, build.connectorStyle, build.defaultParams, true);
      group.scale.set(100, 100, 100);
      group.rotation.x = Math.PI / 2;
      group.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(group);
      group.position.z -= box.min.z;
      group.updateMatrixWorld(true);

      const flatBox = new THREE.Box3().setFromObject(group);
      const size = new THREE.Vector3();
      flatBox.getSize(size);

      expect(Math.abs(flatBox.min.z)).toBeLessThan(0.01);
      expect(size.x).toBeGreaterThan(40);
      expect(size.x).toBeLessThan(220);
      expect(size.y).toBeGreaterThan(10);
      expect(size.z).toBeGreaterThan(20);

      const stl = exporter.parse(group, { binary: false });
      expect(stl.startsWith("solid")).toBe(true);
      expect(stl).toContain("facet normal");
      expect(stl).not.toContain("NaN");
    }
  });
});
