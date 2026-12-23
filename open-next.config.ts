import {defineCloudflareConfig} from '@opennextjs/cloudflare';

/*
 * How the app is packaged for Cloudflare.
 *
 * Deliberately the default configuration. The adapter supports incremental
 * caching, tag revalidation and a queue, all of which need a KV namespace, a
 * D1 database or a Durable Object — paid or quota-bound resources that this
 * milestone does not need, because every page here is prerendered and nothing
 * is revalidated.
 *
 * They are also resources that would have to be created in a Cloudflare
 * account before a build could succeed, which would make this build depend on
 * cloud state that does not exist yet. Adding them later is a line in this
 * file; starting with them would be a dependency with nothing behind it.
 */
export default defineCloudflareConfig();
