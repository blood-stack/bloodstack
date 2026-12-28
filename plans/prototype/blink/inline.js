// Mount the shared Blink viewer inside the catalog's #blink section.
import { mount } from './viewer.js'

for (const root of document.querySelectorAll('#blink [data-blink]')) mount(root)
