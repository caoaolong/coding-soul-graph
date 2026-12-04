import { CourseCard } from '../components/CourseCard'
import { SiteHeader } from '../components/SiteHeader'
import { listCourses } from '../lib/loadCourses'
import { usePreferences } from '../lib/PreferencesContext'

export function HomePage() {
  const courses = listCourses()
  const { t } = usePreferences()

  return (
    <div className="page home-page">
      <div className="atmosphere" aria-hidden="true" />
      <SiteHeader />

      <main className="home-main">
        <section className="home-hero">
          <h1 className="home-brand">Coding Soul Graph</h1>
          <p className="home-lead">{t.homeLead}</p>
        </section>

        <section className="course-gallery" aria-label={t.courseGalleryLabel}>
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </section>
      </main>
    </div>
  )
}
