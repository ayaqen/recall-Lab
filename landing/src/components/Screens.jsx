import libraryPhoto from "../../../docs/images/hero-library.webp";
import phonePhoto from "../../../docs/images/phone-library.webp";
import monitorPhoto from "../../../docs/images/lab-monitor.webp";
import Section from "./Section.jsx";

const PHOTOS = [
  {
    className: "photo wide",
    src: libraryPhoto,
    width: 1800,
    height: 772,
    alt: "A laptop on a long study table in a library at dusk, showing a Recall Lab card whose answer is a Python loop",
    caption: "Answers keep their code formatting. This card is from the programming example course.",
  },
  {
    className: "photo tall",
    src: phonePhoto,
    width: 900,
    height: 1125,
    alt: "A hand holding a phone showing Recall Lab in dark mode, in a library aisle",
    caption: "On a phone set to dark mode, the page turns dark too.",
  },
  {
    className: "photo",
    src: monitorPhoto,
    width: 1600,
    height: 900,
    alt: "A desktop monitor in a glass-walled lab showing Recall Lab's finished day and its courses table",
    caption: "When the day’s cards are done, the courses table shows what is due and your recall rate over the last 30 days.",
  },
];

export default function Screens() {
  return (
    <Section
      id="screens"
      title="Study on a laptop, a phone or the lab’s monitor"
      intro="The review page fits a phone screen and follows your device’s light or dark setting. Publish your copy with GitHub Pages and the same cards are a link away."
    >
      <div className="photos">
        {PHOTOS.map(({ className, caption, ...image }) => (
          <figure className={className} key={image.src}>
            <img {...image} loading="lazy" decoding="async" />
            <figcaption>{caption}</figcaption>
          </figure>
        ))}
      </div>
      <p className="photo-credit">
        The rooms and devices were generated with Higgsfield. Every screen shows a real screenshot of Recall Lab.
      </p>
    </Section>
  );
}
