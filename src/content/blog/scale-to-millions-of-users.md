---
title: "How to scale a system to millions of users"
description: "How to scale from one server to millions of users with stateless web tiers, load balancers, read replicas, caching, and a CDN, and why you rarely need AWS."
pubDate: "2022-11-10T16:00:00.000Z"
updatedDate: "2024-09-22T16:25:01.000Z"
tags: ["system-design", "infrastructure"]
---

Most web apps start on a single server, and they should. When traffic grows past what one machine can handle, you do not need a complex cloud stack right away. You split the system into stateless pieces, add caching and queues where the load hurts first, and keep your hosting bill small for as long as possible.

## Where a single server breaks down

A new project usually runs everything on one machine: application code, static files, and the database. That works well for a small number of users, until three limits show up:

- **Single point of failure.** If that server goes down, the whole product goes down with it.
- **Hardware ceiling.** CPU, memory, disk I/O, and bandwidth cap out on one box.
- **Database contention.** As tables grow, queries compete with web requests for the same resources and response times climb.

Once you hit those limits, break the server apart so each layer can scale on its own.

## The pieces of a scalable architecture

1. **Stateless web tier.** Keep user sessions and uploaded files off your web servers so you can add or remove instances without sticky sessions. Store sessions in a shared store like Redis or a session database, and put uploaded images, videos, and documents in S3-compatible object storage such as DigitalOcean Spaces.
2. **Load balancer.** Put HAProxy or Nginx in front of your web servers to spread traffic across the pool. That lets you swap or add web servers without downtime.
3. **Database read replicas.** In MySQL or PostgreSQL, send all writes to the primary database and route read queries to one or more read replicas. That takes read pressure off the primary when your app is read-heavy.
4. **Caching and NoSQL storage.** Put Redis or Memcached in front of frequently read data such as sessions, API responses, and product details. Use a NoSQL database like MongoDB or Cassandra only when you have unstructured data, such as messages or logs, that does not fit a relational schema.
5. **Content delivery network.** Serve static assets like CSS, JavaScript, images, and video through a CDN such as Cloudflare, Fastly, or DigitalOcean's CDN. Edge servers sit closer to users, which cuts latency and takes static traffic off your origin servers.
6. **Message queues for background work.** Move slow jobs like video encoding or image processing out of the request cycle with RabbitMQ, Apache Kafka, or AWS SQS. Your web servers return a fast response while workers finish the slow work in the background.
7. **Centralized logging and monitoring.** Aggregate server logs in one place with the ELK stack, Fluentd, or Loki. Track server metrics like CPU load, memory, and disk I/O with Prometheus and Grafana, and track business metrics like user growth and revenue with an open-source analytics tool such as PostHog.

## When to add an API gateway

If your system grows into multiple services, put an API gateway such as Kong, Tyk, or Nginx+ in front of them. It acts as a single entry point that handles routing, rate limiting, authentication, and load balancing across microservices.

## Why I skip AWS early on

Many teams default to AWS the moment they think about scale. Having seen AWS bills climb fast as traffic grows, I no longer recommend it for startups or small businesses, especially when you have under 100,000 users.

DigitalOcean covers the same ground for much less:

- **Cheap starting point.** When you have zero users or a few thousand, a $5 per month Droplet is plenty, and ridiculously cheap. As traffic grows, a $20 per month Droplet can handle tens of thousands of users, well up toward 100,000 users, without an unpredictable bill.
- **Same scaling tools.** DigitalOcean includes block storage, S3-compatible object storage through Spaces, a CDN, and load balancers, for far less than AWS, GCP, or Azure charge.
- **Less ops overhead.** Pricing is predictable, deployments are straightforward, and 1-Click Apps cover common services quickly.

Start with a single Droplet, keep your web tier stateless, and upgrade hardware or add components only when traffic demands it. Most teams never need AWS at the start, and there is no reason to pay for it before you have to.

---

Update. FFS, [Hetzner](https://hetzner.cloud/?ref=wlxKwWbpL21C) is half the price of DigitalOcean and now it supports a Singapore region.
