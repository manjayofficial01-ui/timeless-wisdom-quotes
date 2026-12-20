import { Link } from 'react-router-dom';

export function About() {
  return (
    <div className="page">
      <div className="page-head">
        <p className="eyebrow">About</p>
        <h1>A digital sanctuary of wisdom</h1>
        <p>
          Timeless Wisdom Quotes brings together verified thoughts from across generations, civilizations,
          philosophies and cultures. One thought at a time.
        </p>
      </div>

      <section className="panel">
        <h2>The idea</h2>
        <p>
          In a world of noise and endless scrolling, Timeless Wisdom Quotes offers a quiet moment of reflection.
          The quotation is the hero. The image supports it. The interface disappears.
        </p>
        <p>
          There is no feed, no streak, no countdown and no pressure to keep browsing. You are not
          asked to create an account before you can read.
        </p>
      </section>

      <section className="panel">
        <h2>Editorial standards</h2>
        <p>
          We never invent a quotation or attribute one to a person without checking the source. Each
          quotation in the collection is matched against a named edition, with the work title,
          publication year, locator, original language and translator recorded where they apply.
        </p>
        <p>
          Quotations pass through a publication workflow: draft, source review, attribution
          verification, rights review, image matching, editorial approval and publication. Only
          approved, rights-cleared content enters discovery.
        </p>
        <p>
          Direct quotations, excerpts, translations and dramatic lines are labelled separately.
          Where a line is excerpted from a longer passage, the context is shown beneath the
          attribution.
        </p>
      </section>

      <section className="panel">
        <h2>Images</h2>
        <p>
          Every image is either original artwork created for Timeless Wisdom Quotes or properly licensed media.
          Its relationship to the quotation — direct, metaphorical or emotional — is recorded. An
          image never competes with the words, and if it fails to load the quotation remains fully
          readable.
        </p>
      </section>

      <section className="panel">
        <h2>What Timeless Wisdom Quotes is not</h2>
        <p>
          It is not a motivational feed, a social network, a productivity system or a mental-health
          tool. Mood choices are a way of choosing the kind of wisdom you would like to read. They
          are not an assessment, a diagnosis or a record of your emotional state.
        </p>
      </section>

      <p className="field-hint" style={{ marginTop: 22 }}>
        Read the <Link to="/privacy">privacy information</Link> for what is stored on your device.
      </p>
    </div>
  );
}
