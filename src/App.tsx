
import './App.css'
import PolicyPages from './PolicyPages'

const courses = [
  {
    number: '01',
    title: 'Faceless YouTube Channel',
    subtitle: 'Build your digital presence without showing your face.',
    description:
      'Understand how faceless YouTube channels work, discover content opportunities, and learn how to build an audience and explore monetisation.',
    tags: ['YouTube', 'AI Tools', 'Content Creation', 'Monetisation'],
    price: '₹299',
  },
  {
    number: '02',
    title: 'Facebook Organic Growth',
    subtitle: 'Grow your audience without depending on paid advertising.',
    description:
      'Learn how Facebook pages, content strategies, audience engagement and organic reach can help you build a meaningful online presence.',
    tags: ['Facebook', 'Organic Reach', 'Audience Growth', 'Content Strategy'],
    price: '₹299',
  },
]

function App() {
  const path = window.location.pathname.replace(/\\/+$/, '') || '/'
  if (['/contact', '/terms', '/refund-policy', '/privacy-policy'].includes(path)) return <PolicyPages />

  return (
    <div className="academy">



      {/* NAVIGATION */}
      <nav className="nav">
        <div className="brand">
          <div className="brand-icon">A</div>
          <div>AffiNexa <span>Academy</span></div>
        </div>

        <div className="nav-links">
          <a href="#courses">Courses</a>
          <a href="#learn">What You'll Learn</a>
          <a href="#pricing">Pricing</a>
        </div>
        <a className="nav-cta" href="#courses" aria-label="Explore AffiNexa Academy courses">
          Explore Courses ↗
        </a>
      </nav>

      {/* HERO */}
      <section className="hero">
        <div className="festive-confetti" aria-hidden="true" />
        <div>
          <div className="eyebrow">
            ● AFFINEXA ACADEMY PRESENTS
            <span className="offer-pill">NEW YEAR 2027</span>
          </div>

          <h1>
            नया साल।<br />
            नई <span className="gradient">Digital Skills.</span><br />
            नई संभावनाएं।
          </h1>

          <p>
            सिर्फ वीडियो देखना बंद करें। Digital दुनिया को समझें,
            अपनी audience बनाएं और online growth एवं monetisation
            के सही रास्ते सीखें।
          </p>

          <div className="hero-buttons">
            <a className="primary-btn" href="#courses">
              Explore Courses ↗
            </a>
            <a className="secondary-btn" href="#pricing">
              View New Year Offers
            </a>
          </div>
        </div>

        <div className="year-card">
          <span className="year-spark" aria-hidden="true">✦</span>
          <div className="small">AI POWERED LEARNING</div>
          <h2>2027</h2>
          <div className="bottom">LEARN · CREATE · GROW</div>
        </div>
      </section>

      {/* LEARNING BENEFITS */}
      <section className="section" id="learn">
        <div className="section-label">LEARN WITH PURPOSE</div>
        <h2>Knowledge that opens doors.</h2>
        <p className="section-intro">
          इंटरनेट पर जानकारी की कोई कमी नहीं है। लेकिन सही जानकारी
          कहां मिले, क्या सीखें और किस दिशा में आगे बढ़ें —
          यही समझना सबसे जरूरी है।
        </p>

        <div className="features">
          <div className="feature">
            <div className="emoji">🧠</div>
            <h3>Understand the Digital World</h3>
            <p>Digital platforms और उनके काम करने के तरीकों को समझें।</p>
          </div>

          <div className="feature">
            <div className="emoji">🔎</div>
            <h3>Curated Learning Resources</h3>
            <p>सीखने के लिए उपयोगी जानकारी और चुने हुए video resources तक पहुंचें।</p>
          </div>

          <div className="feature">
            <div className="emoji">🚀</div>
            <h3>Discover New Opportunities</h3>
            <p>अपनी digital journey को आगे बढ़ाने के नए अवसर पहचानें।</p>
          </div>
        </div>
      </section>

      {/* COURSES */}
      <section className="section courses" id="courses">
        <div className="section-label">OUR LEARNING PROGRAMS</div>
        <h2>Choose Your Learning Path</h2>
        <p className="section-intro">
          दो courses. दो अलग-अलग opportunities.
          अपनी पसंद से एक चुनें या दोनों साथ सीखें।
        </p>

        <div className="course-grid">
          {courses.map((course) => (
            <div className="course-card" key={course.number}>
              <div className="course-number">COURSE {course.number}</div>
              <h3>{course.title}</h3>
              <div className="course-subtitle">{course.subtitle}</div>
              <p className="course-description">{course.description}</p>

              <div className="tags">
                {course.tags.map((tag) => (
                  <span className="tag" key={tag}>{tag}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ONLY TWO PRICING OPTIONS */}
      <section className="section pricing" id="pricing">
        <div className="section-label">NEW YEAR SPECIAL OFFER</div>
        <h2>Start Learning. Start Growing.</h2>
        <p className="section-intro">
          इस New Year पर अपनी digital learning journey शुरू करें।
          कोई complicated package नहीं। सिर्फ दो straightforward options.
        </p>

        <div className="pricing-grid">

          {/* INDIVIDUAL COURSE */}
          <div className="price-card">
            <div className="course-number">INDIVIDUAL ACCESS</div>
            <h3>Any One Course</h3>
            <div className="price">₹299<small> / course</small></div>

            <ul className="price-list">
              <li>Choose any one course</li>
              <li>Access to selected course material</li>
              <li>Curated learning resources</li>
              <li>Video references</li>
            </ul>

            <a className="price-btn" href="#courses">
              Choose a Course →
            </a>
          </div>

          {/* BUNDLE */}
          <div className="price-card best">
            <div className="popular">✦ BEST VALUE OFFER</div>
            <div className="course-number">COMPLETE LEARNING BUNDLE</div>
            <h3>Both Courses Together</h3>
            <div className="price">₹499<small> / bundle</small></div>

            <ul className="price-list">
              <li>Faceless YouTube Channel</li>
              <li>Facebook Organic Growth</li>
              <li>Learning resources for both</li>
              <li>Curated video references</li>
            </ul>

            <div className="saving">Save ₹99 compared to buying separately!</div>

            <a className="price-btn" href="#courses">
              Explore Both Courses ↗
            </a>
          </div>

        </div>
      </section>

      {/* POSITIONING */}
      <section className="section trust">
        <div className="section-label">THE AFFINEXA APPROACH</div>
        <h2>Less Confusion. More Clarity.</h2>
        <p>
          हमारा उद्देश्य सिर्फ course बेचना नहीं है।
          हमारा उद्देश्य आपको सही दिशा में सीखने, सही resources
          खोजने और digital opportunities को बेहतर तरीके से समझने
          में मदद करना है।
          <br /><br />
          क्योंकि सही जानकारी, सही समय पर, सही तरीके से मिलना
          भी एक बड़ी opportunity है।
        </p>
      </section>

      {/* FOOTER */}
      <footer>
        <div>© 2027 AffiNexa AI Automations · AffiNexa Academy</div>
        <div className="footer-links">
          <a href="/contact">Contact Us</a>
          <a href="/terms">Terms &amp; Conditions</a>
          <a href="/refund-policy">Refund &amp; Cancellation</a>
          <a href="/privacy-policy">Privacy Policy</a>
        </div>
        <div>Learn. Create. Grow.</div>
      </footer>

    </div>
  )
}

export default App
