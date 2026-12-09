---
title: "TypeID PHP: type-safe, sortable IDs for PHP"
description: "A PHP library for TypeIDs: UUIDv7 with a type prefix, like user_01h455vb4pex5vsknk084sn02q. Sortable, URL-safe, and one composer require away."
image: ../../assets/projects/typeid-php.webp
imageAlt: "TypeID for PHP cover with UserId and OrderId classes and identifier generation code."
pubDate: "2025-04-26T10:53:29.000Z"
updatedDate: "2026-05-31T15:36:55.000Z"
tags: ["open-source"]
---

> Update, May 2026: v1.1 is out. It requires PHP 8.4 or newer, and the test suite passes the official TypeID specification.

I built TypeID PHP to bring TypeIDs to PHP projects. A TypeID is a UUIDv7 with a type prefix attached, so every identifier carries the kind of record it points to.

Instead of an opaque UUID like `01890a5d-ac96-774b-bcce-b302099a8057`, you get `user_01h455vb4pex5vsknk084sn02q`. You can tell what entity an ID belongs to on sight.

## Why use TypeID?

- **Type safety.** Checking the prefix stops you from passing a product ID where a user ID belongs.
- **Easier debugging.** Logs and bug reports show `user_` or `product_` instead of an anonymous string.
- **Sortable indexes.** Because the suffix is a UUIDv7, new IDs sort in creation order for better database index locality.
- **Shorter strings.** The base32 suffix is URL-safe and 26 characters long, compared to 36 for a standard UUID.

## Quick example

```php
// Generate a user ID
$userId = TypeID::generate('user');
// user_01h455vb4pex5vsknk084sn02q

// Create a product ID from an existing UUID
$productId = TypeID::fromUuid('product', $uuid);
```

Install it with `composer require jewei/typeid-php`.

To see where TypeIDs fit next to integer keys, read [Database primary key: integer vs UUID vs NanoID](/database-primary-key/).

[![The jewei/typeid-php repository on GitHub](../../assets/content/typeid-php-thumb.png "PHP implementation of TypeIDs: type-safe, K-sortable, and globally unique identifiers inspired by Stripe IDs")](https://github.com/jewei/typeid-php)
