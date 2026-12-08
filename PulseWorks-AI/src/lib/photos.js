// Real photos from Pexels (free to use, no sign-up). To use your own pictures, put them in
// public/images/ and change a link here, for example:  hero: "/images/my-team.jpg"
const px = (id, w = 1600) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

export const photos = {
  hero: px(3184663, 1400),
  assign: px(3183188),
  team: px(3182834),
  dates: px(3184354),
  login: px(3184356),
  register: px(3182779),
  dashboard: px(3183172),
  cta: px(3184359),
};
