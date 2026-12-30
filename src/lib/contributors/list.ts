import { contributorsData } from "$lib/data/contributors";

const APP_AVATAR_URL = /^https:\/\/avatars\.githubusercontent\.com\/in\/\d+(?:\?.*)?$/;

/** Everyone listed on the site: the generated contributors without GitHub App accounts. */
export const contributors = contributorsData.filter((c) => !APP_AVATAR_URL.test(c.imageUrl));
