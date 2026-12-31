---
title: "Database primary key: integer vs UUID vs NanoID"
description: "Integer, UUID, ULID, or NanoID as a primary key? Use an auto-increment integer for joins and a UUID or ULID for public URLs, with a comparison table."
pubDate: "2022-08-31T16:00:00.000Z"
updatedDate: "2026-10-14T00:00:00.000+08:00"
tags: ["system-design", "database"]
---

> Update, October 2026. UUIDv7 is now a standard under RFC 9562. Laravel 12 generates it by default, and PostgreSQL 18 has a built-in `uuidv7()` function. It fixes index order, but not key size. For most systems with under 1 million users and moderate complexity, I still use an integer as the primary key. For the public ID, I now use a TypeID, which is a UUIDv7 with a type prefix.

You do not have to pick between an auto-increment integer and a UUID. For most single-database apps, the cleanest setup uses both: an auto-increment integer as the primary key for internal joins, and a UUID or ULID column for public URLs and APIs.

## Comparing integers, UUIDv7, and NanoID

| Feature                  | Big Integers        | UUIDv7                               | NanoID             |
| ------------------------ | ------------------- | ------------------------------------ | ------------------ |
| **Example**              | 9223372036854775807 | 019535d9-3df7-79fb-b466-fa907fa17f9e | FYaebyAFTGca       |
| **Data Type**            | BIGINT              | BINARY(16) or `uuid`                 | CHAR(12) ascii_bin |
| **Size**                 | 8 bytes             | 16 bytes                             | 12 bytes           |
| **Sequential**           | Yes                 | Yes, time-ordered                    | No                 |
| **Max Records**          | 2<sup>63</sup> signed | 2<sup>74</sup> per millisecond       | 64<sup>12</sup>, about 2<sup>72</sup> |
| **Expose timestamp**     | No                  | Yes                                  | No                 |
| **Expose total records** | Yes                 | No                                   | No                 |
| **Generation at**        | Database            | App, or PostgreSQL 18 `uuidv7()`     | App                |

The example `BIGINT` is the signed maximum. MySQL also has `BIGINT UNSIGNED`, which goes up to 2<sup>64</sup>, while PostgreSQL has no unsigned types. The NanoID column uses a custom 12-character length instead of the 21-character default. In MySQL, store it as `CHAR(12) CHARACTER SET ascii COLLATE ascii_bin`. The default collation ignores case, so `abc` and `ABC` would collide on a unique index.

### Integer as the primary key

Use an auto-increment integer as your primary key for internal work:

- **Compact and sequential.** A `BIGINT` takes 8 bytes and appends in order, which keeps B-tree indexes tight and fast.
- **Easy to read and debug.** You can remember or double-click an ID like `1234` in a query or log, instead of wrestling with `70E2E8DE-500E-4630-B3CB-166131D35C21`.
- **Cheap internal joins.** Foreign keys and joins across tables stay small and fast.

### UUID or ULID for external URLs

Store a UUID or ULID in a separate unique column for anything exposed outside your database:

- **Hide record counts.** Competitors cannot read your user or order count from a URL, and guessing the next record gets much harder.
- **Do not treat it as access control.** Anyone with the link can still request the record, so always check permissions on the server. Keep in mind that UUIDv7 and ULID also reveal when a record was created.
- **Unique across systems.** UUIDs and ULIDs stay globally unique across distributed systems without database synchronization.

If people will read your IDs, add a type prefix. Stripe-style IDs such as `user_01h455vb4pex5vsknk084sn02q` tell you what record they point to at a glance. I wrote [TypeID PHP](/introducing-typeid-php/) for this, and TypeIDs are now the public IDs in my own apps. A TypeID encodes a UUIDv7 with a prefix, so the database still stores a 16-byte UUID.

## Why not just UUIDv7?

UUIDv4 is random, so each new key lands somewhere in the middle of the index. InnoDB stores rows in primary key order, so random keys split pages and spread writes across the whole table. UUIDv7 puts a 48-bit timestamp first, so new keys go to the end of the index, just as integers do. That fixes the ordering problem.

It does not fix size. A UUID takes 16 bytes, twice a `BIGINT`, and every foreign key that points to the table pays that cost again. In InnoDB, every secondary index stores the primary key too, so a table with five secondary indexes stores it five more times.

UUIDv7 is the best UUID to use as a primary key. For a single database, the integer is still smaller and easier to read, and the separate UUID column covers everything the outside world sees.

## When I use a UUID or ULID as the primary key

Most of my Laravel apps use integer primary keys. A few use a UUID or ULID as the primary key instead, because the integer stops working when:

- **The client creates the ID.** Offline-first and mobile apps create records before the server sees them.
- **Records from several databases merge.** Integer keys from two databases collide.
- **You shard.** Each shard can create keys without a central sequence.
- **You need the ID before the insert.** For example, you need to queue a job or write related records in one go.

In those cases, use UUIDv7 or ULID. Do not use UUIDv4.

## Example table structure

```sql title="schema-mysql.sql"
CREATE TABLE example_table (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,  -- Internal Primary Key
  uuid BINARY(16) NOT NULL UNIQUE,       -- External Identifier (UUID/ULID)
  ...
);
```

MySQL has no UUIDv7 function, so generate the value in the app. PostgreSQL 18 can do it in the database:

```sql title="schema-postgres.sql"
CREATE TABLE example_table (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  public_id uuid NOT NULL UNIQUE DEFAULT uuidv7(),
  ...
);
```

In Laravel 12 and later, the `HasUuids` trait generates UUIDv7. `Str::orderedUuid()` creates the older ordered UUIDv4 format, which is only worth keeping for existing tables.

Managed databases such as Amazon RDS and PlanetScale make operations easier, but they do not change how your keys sit in an index. Pick the integer primary key plus a public UUID or TypeID column by default, and switch to a UUIDv7 primary key only when you hit one of the four cases above.
