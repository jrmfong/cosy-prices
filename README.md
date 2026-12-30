# Cosy Prices

A static website that shows live Cosy Octopus electricity rates for any UK region. South East England (region J) is the default.

- Shows the rate now, the next rate, and the next Cosy window with a countdown.
- Shows today's Cosy, Standard and Peak rates and the standing charge.
- Has a chart and a list of the periods for today and tomorrow.
- Has a switch between Cosy (variable) and Cosy 12M Fixed. The site remembers your choice.

## Compare tariffs (compare.html)

Enter your Octopus API key (the page finds your account number from it). Get the key from https://octopus.energy/dashboard/new/accounts/personal-details/api-access/ (sign-in needed). The page downloads your smart meter
readings and shows what you would have paid on each tariff over the last week, month,
3 months, 6 months and year. It can use the prices at the time, or today's prices.

How the API key is protected:
- It is sent only to `api.octopus.energy` over HTTPS. A strict Content Security Policy blocks every other connection, and there is no third-party code.
- It is never saved (no cookies, no browser storage, never in the URL). The input is cleared at once, and the key is dropped after the readings download.
- Your browser's password manager can save the key if you agree. The website itself never stores it.
- To show results after a refresh, the page saves the account number, meter number, tariff history and meter readings (never the key) in browser storage. "Clear saved data" deletes them.
- The page will not run inside another site's frame.

## Run locally

    python3 -m http.server 8000
    # open http://localhost:8000

## Deploy

Upload `index.html`, `styles.css` and `app.js` to any static host. There is no build step.

## Notes

- The site gets the newest Cosy products from the Octopus API, so it picks up new product versions automatically.
- The fixed-plan prices are the current offer. If you fixed earlier, your locked-in prices may be different.
- Choose your region from the drop-down. The site remembers your choice. To change the default region, edit `DEFAULT_REGION` at the top of `app.js`.

## Credits

Inspired by [AgileBuddy](https://agilebuddy.uk/), an independent site for Octopus Energy customers. The ideas for the appliance optimiser (its result columns, allowed time slots and start or finish delay timers) and the tariff comparison come from AgileBuddy's tools. The code in this repository was written separately and does not copy AgileBuddy's code.

## Design decisions

The important decisions about this site, and the reasons for them, are recorded as architecture decision records in [docs/adr](docs/adr/README.md).
