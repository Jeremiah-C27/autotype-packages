# Wayland destination protection

Autotype sends keyboard events through the RemoteDesktop portal. A desktop portal
backend must offer keyboard control, regardless of which focus adapter is used.
Some Hyprland/Sway portal installations provide only screenshots or screencasts;
those cannot type through this backend. Installing a focus adapter does not add
keyboard control to a compositor. There is no silent Xwayland or privileged-input
fallback.

**Protect destination** is enabled by default. On supported desktops, Autotype
captures the focused window after the countdown and checks it before each
character. A changed window, missing window, failed query, or lost bridge stops
the run. When a focus adapter cannot be enabled, keyboard permission is not
requested. You may explicitly turn off protection before enabling typing; the
app then displays that switching windows can redirect the remaining text.

This protects windows, not individual text fields or browser tabs. Checking focus
and sending a key are separate operations, so a focus change between them can
still redirect a key. Hyprland/Sway use polling and can miss a switch away and back
between checks. GNOME/KDE also track focus generations to detect such round trips
once their events have been delivered.

## GNOME

The companion GNOME Shell extension provides focused-window identity, a focus
change generation, and held Shift/Ctrl/Alt/AltGr/Super modifier state. It exposes no
window titles or text and does not enable Shell unsafe mode. Autotype pauses while
these modifiers are held, checking cancellation and destination changes as it
waits. Caps Lock and Num Lock do not pause typing.

The extension uses the GNOME 45+ ES module API and declares Shell versions 45–50.
Live verification on each declared Shell version remains required; protocol and
JavaScript harness tests alone do not establish compositor compatibility.

The extension is embedded in the Linux executable, including npm installs. Export
it into a new directory, zip its contents, install, and enable it:

```sh
autotype-rs --export-gnome-extension ./autotype-focus-extension
(cd autotype-focus-extension && zip ../autotype-focus-extension.zip metadata.json extension.js)
gnome-extensions install ./autotype-focus-extension.zip
gnome-extensions enable autotype-focus@autotype
```

Use `./autotype` in place of `autotype-rs` for a standalone executable. The export
refuses to overwrite an existing directory. GNOME may require logout/login after
first installing the extension. Disable it with:

```sh
gnome-extensions disable autotype-focus@autotype
```

Disable/re-enable or removal makes the bridge unavailable to a protected run.

## KDE Plasma

The adapter targets the KWin 6 scripting API. When protection is enabled, Autotype
loads its bundled focus script into KWin for this app session and unloads it when
disconnected or closed. It does not modify persistent KWin configuration or start
other scripts. Each instance uses a unique plugin name and bus destination.

The script reports opaque `internalId` values and focus generations. The receiver
accepts updates only from the KWin bus owner captured at connection time. A KWin
restart or script unload stops a protected run. Normal app shutdown waits for worker cleanup and unloads the
script; force-killing the app can leave it resident until KWin restarts. A startup without a usable window
ID also prevents typing.

## Hyprland

The adapter uses `$XDG_RUNTIME_DIR/hypr/$HYPRLAND_INSTANCE_SIGNATURE/.socket.sock`
and the `j/activewindow` IPC request. It compares the active window address before
each character. Modern runtime-directory socket layout is required. No `hyprctl`
subprocess is spawned and the app does not change compositor configuration.

## Sway

The adapter connects to `$SWAYSOCK` and sends the documented i3 IPC `GET_TREE`
request. It finds the focused container, including floating containers, and
compares its ID before each character. Broken, oversized, or malformed replies
stop the run. Tree replies can contain titles; Autotype retains only the window
ID for its guard and does not log or save the replies.

KDE, Hyprland and Sway adapters do not provide reliable physical modifier-state
monitoring. Release modifier keys before typing. The focus guard is independent
of global start/stop shortcuts, which are developed separately.

## Permission lifecycle

When enabling typing, Autotype creates a hidden per-user
`org.autotype.Autotype.desktop` descriptor if none exists, so newer portals can
associate the connection with the app. Existing desktop entries are preserved.
This descriptor contains the executable path and no text or permission token.

Cancel works during the permission dialog, countdown, and typing. Portal waits
are bounded; cancellation of an in-flight press still attempts a bounded release
before retiring the session. A failed or ambiguous send requires enabling typing
again. The app subscribes to the session's `Closed` signal and detects bus loss or portal owner replacement,
including while idle, so revoked permission no longer leaves it showing ready.

**Remember access** is opt-in. On RemoteDesktop v2, Autotype asks the desktop
to persist keyboard-only permission and saves the returned opaque restore token
under `$XDG_STATE_HOME/autotype/portal-permission` (default
`~/.local/state/autotype/portal-permission`). The app directory is private and the
file has mode 0600. Symlinks and shared permission-state paths are refused.
Tokens are consumed once and replaced with the next token. Text and destination
IDs remain in memory. A saved token selects the remember option next launch;
unchecking it before enabling removes the saved token. Older portals still work
but cannot restore permission. The desktop may reject restoration or prompt again.

**Disconnect** closes the session and deletes the local restore token. Revoking
remembered permission at the desktop level remains a desktop-settings action.

## Verification

Automated checks cover the four adapter protocols, GNOME/KWin script behavior,
KWin sender authentication, bridge loss, cancellation during approval and sends,
timeouts, key-release failure, idle revocation, token rotation and v1 fallback.
Real GNOME/KDE/Hyprland/Sway desktop tests are still pending. Validate keyboard
approval, mixed text, modifier behavior, destination changes, disconnect, and
re-enable on a real desktop before claiming release compatibility.
