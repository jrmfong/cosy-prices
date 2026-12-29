# Cosy Prices

A static website that shows live Cosy Octopus electricity rates for any UK region. South East England (region J) is the default.

- Shows the rate now, the next rate, and the next Cosy window with a countdown.
- Shows today's Cosy, Standard and Peak rates and the standing charge.
- Has a chart and a list of the periods for today and tomorrow.
- Has a switch between Cosy (variable) and Cosy 12M Fixed. The site remembers your choice.

## Run locally

    python3 -m http.server 8000
    # open http://localhost:8000

## Deploy

Upload `index.html`, `styles.css` and `app.js` to any static host. There is no build step.

## Notes

- The site gets the newest Cosy products from the Octopus API, so it picks up new product versions automatically.
- The fixed-plan prices are the current offer. If you fixed earlier, your locked-in prices may be different.
- Choose your region from the drop-down. The site remembers your choice. To change the default region, edit `DEFAULT_REGION` at the top of `app.js`.
