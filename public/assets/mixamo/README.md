# Mixamo player asset exports

Montion includes an FBX runtime loader. The game will use a full skinned Mixamo character and its motion clips when these files are present. The public repository does not contain Adobe/Mixamo account exports.

## Export checklist

1. Log in at https://www.mixamo.com using your Adobe ID.
2. Choose a humanoid character in a neutral stance, or upload a custom character.
3. Download the character as **FBX Binary / With Skin**.
4. Download the following animations with **FBX Binary / Without Skin**, using the same character/skeleton: Idle, Walking, Running, Sprinting, Soccer Pass, Soccer Shot, Standing Tackle, Cheering.
5. Keep the default Mixamo bone names and do not rename the files.

## Required paths

```
public/assets/mixamo/player.fbx
public/assets/mixamo/animations/Idle.fbx
public/assets/mixamo/animations/Walking.fbx
public/assets/mixamo/animations/Running.fbx
public/assets/mixamo/animations/Sprinting.fbx
public/assets/mixamo/animations/Soccer Pass.fbx
public/assets/mixamo/animations/Soccer Shot.fbx
public/assets/mixamo/animations/Standing Tackle.fbx
public/assets/mixamo/animations/Cheering.fbx
```

Without these account-exported files, Montion uses its built-in procedural fallback model. Adobe's official FAQ states that Mixamo characters and animations can be used royalty-free in games; review the current Mixamo terms for your distribution workflow.
