import Gio from 'gi://Gio';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const IFACE_XML = `
<node>
  <interface name="io.github.abofficial.DevDioramaPointer">
    <method name="GetPointer">
      <arg type="d" direction="out" name="nx"/>
      <arg type="d" direction="out" name="ny"/>
    </method>
  </interface>
</node>`;

const OBJECT_PATH = '/io/github/abofficial/DevDioramaPointer';

export default class DevDioramaPointerExtension extends Extension {
    enable() {
        this._dbus = Gio.DBusExportedObject.wrapJSObject(IFACE_XML, this);
        this._dbus.export(Gio.DBus.session, OBJECT_PATH);
    }

    disable() {
        if (this._dbus) {
            this._dbus.unexport();
            this._dbus = null;
        }
    }

    GetPointer() {
        const [px, py] = global.get_pointer();
        const count = global.display.get_n_monitors();
        let geom = global.display.get_monitor_geometry(0);
        for (let i = 0; i < count; i++) {
            const g = global.display.get_monitor_geometry(i);
            if (px >= g.x && px < g.x + g.width && py >= g.y && py < g.y + g.height) {
                geom = g;
                break;
            }
        }
        const nx = Math.max(0, Math.min(1, (px - geom.x) / Math.max(1, geom.width)));
        const ny = Math.max(0, Math.min(1, (py - geom.y) / Math.max(1, geom.height)));
        return [Math.round(nx * 1000) / 1000, Math.round(ny * 1000) / 1000];
    }
}
