# Individual Group Exporter

Blockbench plugin, very literally exports every group in a root group as its own Java model, and centers it to [8, 8, 8] to be compatible with the [GameMaster animation format](https://github.com/CrunchMunchCreations/GameMaster).

Additionally, if the exported model ends up being too big, it'll just scale it down for you automatically, and write down the percentage to scale it back up to.
