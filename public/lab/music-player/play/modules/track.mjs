export const AUDIO_SRC = "../../../audio/Sia-Unstoppable.mp3";
export const BAR_COUNT = 220;

export const TRACK = Object.freeze({
  title: "Sia - Unstoppable (Male Version)",
  artist: "misterluka",
  genre: "Cover",
  tags: Object.freeze(["unstoppable", "sia", "male cover", "pop"]),
  description:
    "Male cover of Sia — Unstoppable.\nA SoundCloud-style listen-page demo for the Xephyrus lab: waveform scrubbing, time-anchored comments, and a sticky mini player.",
  plays: "48.2M",
  likes: "612K",
  reposts: "48.9K",
});

/** @typedef {{ user: string, at: number, text: string, color: string }} TrackComment */

/** @type {readonly TrackComment[]} */
export const COMMENTS = Object.freeze([
  { user: "Jordan", at: 24, text: "goated love sia", color: "#ff8e62" },
  { user: "Karma", at: 15, text: "I used this song to show how strong I am", color: "#7a2cff" },
  { user: "Yoon", at: 45, text: "멈출 수 없는", color: "#3399ff" },
  { user: "Angelina", at: 46, text: "amazing", color: "#5cd363" },
  { user: "Kim", at: 4, text: "Omg", color: "#ff5500" },
  { user: "Harin", at: 18, text: "쩔어", color: "#ffba00" },
  { user: "Seok", at: 55, text: "she so unstoppable", color: "#0099ff" },
  { user: "Mina", at: 84, text: "67!!!!", color: "#cc4400" },
]);
