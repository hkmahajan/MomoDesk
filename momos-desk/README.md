# MomosDesk

MomosDesk is a local browser POS for taking orders, recording Cash or UPI payments, printing receipts, and reviewing sales.

## Run locally

```sh
npm ci
npm run dev
```

Use the URL printed by Vite. Run the following commands to check and serve a production build.

```sh
npm run lint
npx tsc -b
npm run build
npm run preview
```

The editable menu and prices are in `src/menu.ts`. Products are priced in rupees in the UI and stored as integer paise. Parcel packing starts at ₹10 and can be adjusted at checkout.

## Operator sign-in

On first use, create one operator account for this browser and origin. By default, sign-in survives a refresh in the same tab. Select **Remember me** to remember access in this browser for seven days. **Sign out** clears the remembered session. **Forgot Password?** explains the available options for a browser-local account.

The account uses a salted PBKDF2 password verifier through Web Crypto. Passwords are never stored directly. The sign-in screen is a browser-local access gate. Protection from someone with access to the browser profile or developer tools requires server-side authentication and data authorization. Opening the app on a non-localhost address requires HTTPS for Web Crypto.

## Ordering and persistence

Select items, the order type, and the payment method. **Complete order** records a completed sale. **Save as pending** saves the order for completion in Order History. The payment method is operator-recorded. Confirm UPI payment in your payment app. Order cancellation keeps the original order and payment record. It does not issue a refund.

`src/orderRepository.ts` owns the IndexedDB connection and transactions. The database assigns an auto-incrementing ID and commits the corresponding unique order number in the same transaction. Each order stores an immutable snapshot of product names, variants, quantities, prices, and totals. Status writes read the current record in the write transaction before applying a transition. A storage failure during checkout leaves the cart available for retry.

`src/App.tsx` shares order data among New Order, Order History, and Dashboard. Writes refresh the data immediately, and a BroadcastChannel notifies other tabs on the same origin. Browser refreshes and restarts retain orders within the same browser profile and origin. Vite dev and preview ports use separate stores. Clearing browser site data removes the local order records.

Open an order from History to reprint it, mark it completed, or cancel it with confirmation. Receipts use the browser's print dialog and can be saved as PDFs through the browser.

## Sales calculations

`src/sales.ts` calculates reports from the saved records. It filters orders by creation date in the browser's local timezone. Custom dates are inclusive, and the last 7 and 30 days include today. Order timestamps are stored in UTC.

- Total orders counts all records created within the period. Pending and cancelled records stay visible in this count.
- Sales revenue, collections, items sold, average order value, and order-type distribution include completed orders only. The average divides completed revenue by the number of completed orders, rounded to the nearest paise.
- Revenue and collections include packing charges. Product revenue sums item line totals. Item counts use ordered quantities.
- Hourly sales group completed revenue by local hour across the selected period. Daily revenue groups it by local date. Variants are ranked by quantity sold.

## Design assets

The menu photography and header mark were generated with the built-in image generation tool. The menu image is encoded as JPEG and the transparent mark is resized for the header.

**Menu photography prompt**

> Create one square photorealistic food product photography sprite sheet for a MomosDesk Indian takeaway POS menu, a precisely evenly divided 2 by 2 grid with no gutters or dividers. Every quadrant has identical warm pale ivory tabletop background, identical overhead-three-quarter camera, crisp professional warm lighting, subject perfectly centered within its own entire quadrant with breathing room. Top left: 6 pale steamed pleated momos with cilantro in black shallow plate. Top right: 6 golden crisp rough Kurkure fried momos in black shallow plate. Bottom left: 6 deep orange-red peri-peri coated pleated momos in black shallow plate. Bottom right: isolated squat 250ml red chilli sauce glass bottle with black cap and warm red label, readable text unnecessary. The three black plates fill roughly 85 percent of their own quadrant width with the food large and appetizing. The bottle must fit fully within its quadrant. Equal square cells, never allow a subject or shadow to cross the midlines, no type, no markings, no branding, no UI. Match commercial Indian takeaway product thumbnails.

**Header mark prompt**

> A single small vector-like logo icon for an Indian momos takeaway POS brand. One front-facing round steamed momo with a tiny knotted peak at center, five dark brown vertical pleat lines fanning down toward the sides, plump pale warm golden-beige dough, two subtle honey-gold bands near the bottom. A softly outlined, hand-drawn flat two-tone icon, broad low dome silhouette with flat base, clean and readable at 48px. Center the icon, fill about 88% of the frame width, on a genuinely transparent background. One dumpling only, no text, no plate, no shadow, no surrounding shapes.

### Login artwork

Both login backgrounds were generated with the built-in image generation tool and encoded as JPEGs.

Desktop prompt

> Photorealistic food photography background plate for the LEFT panel of a desktop login page for an Indian momo stall. Use portrait composition 4:5. A rustic round bamboo steamer basket filled with five plump, glossy steamed pleated momos garnished with sliced green onion and red chili flakes, reaching from the lower left to lower center. A small dark bowl of vivid red chili sauce sits at the lower right of the basket, another small cup of white sauce just behind it. Wisps of steam rise above the basket toward upper left. Basil leaves and scattered chili flakes at lower left. The food group fills about 90 percent of the image width. Soft studio food lighting from upper left, creamy golden dumplings and rich forest green seamless background and tabletop, rich but natural. Position the top of the bamboo steamer around 39 percent from the top and its base around 77 percent; keep the upper right third dark green and uncluttered for live lettering, and bottom 17 percent dark forest green without objects for live feature tiles. No text, no logos, no graphical shapes, no interface. Commercial welcoming restaurant photography.

Mobile prompt

> Photorealistic panoramic food photo, very wide 2.4:1 composition, for an Indian momo stall mobile website header. A large circular bamboo steamer basket with five plump pleated steamed momos garnished with sliced green onion and pepper flakes is positioned to the RIGHT of center, its base close to the lower edge; both a small dark bowl with red chili sauce and a small bowl with cream sauce sit to its right, still within the frame. Delicate rising curls of steam visible above the basket. Slightly overhead three-quarter camera, warm soft food lighting. Deep forest green seamless tabletop and backdrop, rich and clean with subtle texture. Leave the entire left quarter of the frame dark green and empty, for live shop lettering added later. The food dominates the right side. No lettering, no branding, no layout elements or mockup. Produce only the photo.
