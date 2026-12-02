import { Link } from 'react-router-dom'
import type { CourseMeta } from '../types/course'

interface CourseCardProps {
  course: CourseMeta
}

export function CourseCard({ course }: CourseCardProps) {
  return (
    <Link to={`/courses/${course.id}`} className="course-card">
      <div className="course-card-cover">
        <img src={course.cover} alt="" loading="lazy" />
      </div>
      <div className="course-card-body">
        <h2>{course.title}</h2>
        <p>{course.summary}</p>
      </div>
    </Link>
  )
}
