/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as applications from "../applications.js";
import type * as files from "../files.js";
import type * as lib_adoption from "../lib/adoption.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_cities from "../lib/cities.js";
import type * as lib_files from "../lib/files.js";
import type * as lib_limits from "../lib/limits.js";
import type * as lib_notifications from "../lib/notifications.js";
import type * as lib_petCards from "../lib/petCards.js";
import type * as lib_rateLimits from "../lib/rateLimits.js";
import type * as lib_validators from "../lib/validators.js";
import type * as migrations from "../migrations.js";
import type * as notifications from "../notifications.js";
import type * as pets from "../pets.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  applications: typeof applications;
  files: typeof files;
  "lib/adoption": typeof lib_adoption;
  "lib/auth": typeof lib_auth;
  "lib/cities": typeof lib_cities;
  "lib/files": typeof lib_files;
  "lib/limits": typeof lib_limits;
  "lib/notifications": typeof lib_notifications;
  "lib/petCards": typeof lib_petCards;
  "lib/rateLimits": typeof lib_rateLimits;
  "lib/validators": typeof lib_validators;
  migrations: typeof migrations;
  notifications: typeof notifications;
  pets: typeof pets;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
