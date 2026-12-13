# Using Tapline as the printer's screen

Run these on the Pi that has the touchscreen (same machine as OctoPrint, or any
device on the network – then replace `localhost:5000` with the printer's address).

1. **Auto-login for the screen** – add to `~/.octoprint/config.yaml` so the
   kiosk needs no password (only local connections are logged in):

       accessControl:
         autologinLocal: true
         autologinAs: kiosk        # an existing OctoPrint user
         localNetworks:
           - 127.0.0.0/8

2. **Start the browser on boot**
   - Raspberry Pi OS (Wayland / labwc): add this line to `~/.config/labwc/autostart`

         /home/pi/OctoPrint-Tapline/kiosk/tapline-kiosk.sh &

   - Older X11 desktops: add to `~/.config/lxsession/LXDE-pi/autostart`

         @/home/pi/OctoPrint-Tapline/kiosk/tapline-kiosk.sh

3. Optional: `sudo apt install unclutter` (X11) to hide the mouse pointer.
   The `kiosk=1` URL flag already hides the cursor and the "Classic UI" link.
4. In Tapline's settings, enable "Use Tapline as the default UI" if you want
   every browser to get it, not only the kiosk.
