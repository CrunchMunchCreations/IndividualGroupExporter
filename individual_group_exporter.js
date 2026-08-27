/// <reference types="./node_modules/blockbench-types/custom/blockbench"/>
/// <reference types="./node_modules/blockbench-types/generated/main"/>
/// <reference types="./node_modules/electron"/>

// const { Plugin } = require("blockbench-types/generated/plugin_loader");

let exportGroupButton;

Plugin.register('individual_group_exporter', {
    title: "Individual Group Exporter",
    author: "BluSpring",
    icon: "icon",
    description: "Allows exporting multiple groups into their own model files individually.",
    version: "1.0.0",
    variant: "desktop",
    onload() {
        exportGroupButton = new Action('export_groups_as', {
            name: "Export Child Groups",
            description: "Exports children groups in this group as their own model files",
            icon: 'save',
            async click() {
                const dir = Filesystem.pickDirectory({
                    resource_id: 'individual_group_exporter',
                    title: "Select a directory to export your groups to"
                });;

                if (!!dir) {
                    let exportedNames = [];

                    /** @param {Group} group */
                    function exportGroup(group) {
                        let exportableElements = [];

                        if (exportedNames.includes(group.name)) {
                            Blockbench.showQuickMessage(`Didn't include ${group.name} because it's already been exported!`);
                            return;
                        }

                        exportedNames.push(group.name);

                        for (const element of group.children) {
                            if (element.type == 'group') {
                                exportGroup(element);
                            } else if (element.type == 'cube') {
                                exportableElements.push(element);
                            }
                        }

                        if (exportableElements.length > 0) {
                            const codec = Codecs['java_block'];
                            const lastOutliner = Outliner.root;
                            Outliner.root = [];

                            function calculateBoundingBox() {
                                let boundingBox = [];

                                for (const element of exportableElements) {
                                    if (element.type != 'cube')
                                        continue;

                                    /** @type {Cube} */
                                    //let element = element;

                                    // calculate bounding box
                                    if (!boundingBox[0])
                                        boundingBox[0] = [element.from[0], element.from[1], element.from[2]];

                                    if (!boundingBox[1])
                                        boundingBox[1] = [element.to[0], element.to[1], element.to[2]];

                                    if (element.from[0] < boundingBox[0][0])
                                        boundingBox[0][0] = element.from[0];
                                    if (element.from[1] < boundingBox[0][1])
                                        boundingBox[0][1] = element.from[1];
                                    if (element.from[2] < boundingBox[0][2])
                                        boundingBox[0][2] = element.from[2];

                                    if (element.to[0] > boundingBox[1][0])
                                        boundingBox[1][0] = element.to[0];
                                    if (element.to[1] > boundingBox[1][1])
                                        boundingBox[1][1] = element.to[1];
                                    if (element.to[2] > boundingBox[1][2])
                                        boundingBox[1][2] = element.to[2];
                                }

                                if (!boundingBox[0] || !boundingBox[1])
                                    return [[0, 0, 0], [0, 0, 0]];

                                return boundingBox;
                            }

                            // i'm. shocked that this worked immediately.
                            // i wasn't expecting this to work.
                            for (const element of exportableElements) {
                                if (element.type != 'cube')
                                    continue;

                                const offsetX = -group.origin[0] + 8;
                                const offsetY = -group.origin[1] + 8;
                                const offsetZ = -group.origin[2] + 8;

                                element.from[0] += offsetX;
                                element.from[1] += offsetY;
                                element.from[2] += offsetZ;
                                element.to[0] += offsetX;
                                element.to[1] += offsetY;
                                element.to[2] += offsetZ;
                                element.origin[0] += offsetX;
                                element.origin[1] += offsetY;
                                element.origin[2] += offsetZ;

                                Outliner.root.push(element);
                            }

                            // okay now we need to figure out a scale.
                            let scale = [1, 1, 1];
                            let boundingBox = calculateBoundingBox();

                            // let center = [
                            //     (boundingBox[0][0] + boundingBox[1][0]) / 2,
                            //     (boundingBox[0][1] + boundingBox[1][1]) / 2,
                            //     (boundingBox[0][2] + boundingBox[1][2]) / 2
                            // ];
                            let center = [8, 8, 8];
                            let offset = [0, 0, 0];
                            console.log(boundingBox);
                            // only scale if it's detected to be necessary.
                            if (false && (boundingBox[0].some(a => a < -16) || boundingBox[1].some(a => a > 32))) {
                                scale[0] = 48 / (boundingBox[1][0] - boundingBox[0][0]);
                                scale[1] = 48 / (boundingBox[1][1] - boundingBox[0][1]);
                                scale[2] = 48 / (boundingBox[1][2] - boundingBox[0][2]);
                                console.log(scale);
                                console.log(center);

                                if (scale[0] != 0 && scale[0] < 1)
                                    ModelScaler.scaleElements(exportableElements, [], scale[0], center, {x: true});
                                if (scale[1] != 0 && scale[1] < 1)
                                    ModelScaler.scaleElements(exportableElements, [], scale[1], center, {y: true});
                                if (scale[2] != 0 && scale[2] < 1)
                                    ModelScaler.scaleElements(exportableElements, [], scale[2], center, {z: true});

                                boundingBox = calculateBoundingBox();
                                console.log(boundingBox);
                                if (boundingBox[0].some(a => a < -16)) {
                                    offset[0] = Math.max(boundingBox[0][0] + 16, 0);
                                    offset[1] = Math.max(boundingBox[0][1] + 16, 0);
                                    offset[2] = Math.max(boundingBox[0][2] + 16, 0);
                                    console.log(offset);
                                } 
                                
                                if (boundingBox[1].some(a => a > 32)) {
                                    offset[0] = Math.min(boundingBox[1][0] - 32, 0);
                                    offset[1] = Math.min(boundingBox[1][1] - 32, 0);
                                    offset[2] = Math.min(boundingBox[1][2] - 32, 0);
                                    console.log(offset);
                                }

                                if (!offset.allEqual(0)) {
                                    for (const element of exportableElements) {
                                        if (element.type != 'cube')
                                            continue;

                                        const offsetX = offset[0];
                                        const offsetY = offset[1];
                                        const offsetZ = offset[2];

                                        element.from[0] += offsetX;
                                        element.from[1] += offsetY;
                                        element.from[2] += offsetZ;
                                        element.to[0] += offsetX;
                                        element.to[1] += offsetY;
                                        element.to[2] += offsetZ;
                                        element.origin[0] += offsetX;
                                        element.origin[1] += offsetY;
                                        element.origin[2] += offsetZ;
                                    }
                                }
                            }

                            codec.write(codec.compile(), `${dir}/${group.name}.json`);

                            // okay, reset scaling now.
                            if (false) {
                            if (!offset.allEqual(0)) {
                                for (const element of exportableElements) {
                                    if (element.type != 'cube')
                                        continue;

                                    const offsetX = offset[0];
                                    const offsetY = offset[1];
                                    const offsetZ = offset[2];

                                    element.from[0] -= offsetX;
                                    element.from[1] -= offsetY;
                                    element.from[2] -= offsetZ;
                                    element.to[0] -= offsetX;
                                    element.to[1] -= offsetY;
                                    element.to[2] -= offsetZ;
                                    element.origin[0] -= offsetX;
                                    element.origin[1] -= offsetY;
                                    element.origin[2] -= offsetZ;
                                }
                            }

                            if (scale[0] != 0 && scale[0] < 1)
                                ModelScaler.scaleElements(exportableElements, [], 1 / scale[0], center, {x: true});
                            if (scale[1] != 0 && scale[1] < 1)
                                ModelScaler.scaleElements(exportableElements, [], 1 / scale[1], center, {y: true});
                            if (scale[2] != 0 && scale[2] < 1)
                                ModelScaler.scaleElements(exportableElements, [], 1 / scale[2], center, {z: true});

                            console.log([1, 1, 1].V3_divide(scale[0], scale[1], scale[2]));
                            }

                            for (const element of exportableElements) {
                                if (element.type != 'cube')
                                    continue;

                                const offsetX = -group.origin[0] + 8;
                                const offsetY = -group.origin[1] + 8;
                                const offsetZ = -group.origin[2] + 8;

                                element.from[0] -= offsetX;
                                element.from[1] -= offsetY;
                                element.from[2] -= offsetZ;
                                element.to[0] -= offsetX;
                                element.to[1] -= offsetY;
                                element.to[2] -= offsetZ;
                                element.origin[0] -= offsetX;
                                element.origin[1] -= offsetY;
                                element.origin[2] -= offsetZ;
                            }

                            Outliner.root = lastOutliner;

                            if (false)
                            if (
                                scale[0] != 0 && scale[0] < 1 ||
                                scale[1] != 0 && scale[1] < 1 ||
                                scale[2] != 0 && scale[2] < 1 || !offset.allEqual(0)
                            ) {
                                // hack to force the view to update
                                ModelScaler.scaleElements(exportableElements, [], 1, [0, 0, 0], 'x');
                            }
                        }
                    }

                    exportGroup(getCurrentGroup());
                }
            }
        });

        Group.prototype.menu.addAction(exportGroupButton);
    },
    onunload() {
        if (!!exportGroupButton) {
            Group.prototype.menu.removeAction(exportGroupButton);
        }
    }
});