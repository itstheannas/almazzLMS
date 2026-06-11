import Link from "next/link";
import { Clock } from "lucide-react";
import { TriangleField } from "@/components/brand/triangles";
import { AlmazzIcon } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import {
  COURSE_LEVELS,
  COURSE_LANGUAGES,
  COURSE_TYPES,
} from "@/lib/validation/course";
import type { Course } from "@/types/database";

const label = (
  list: readonly { value: string; label: string }[],
  value: string,
) => list.find((o) => o.value === value)?.label ?? value;

const STATUS_VARIANT = {
  draft: "warning",
  active: "success",
  archived: "neutral",
} as const;

export function CourseCard({ course }: { course: Course }) {
  return (
    <Link
      href={`/courses/${course.id}`}
      className="group block overflow-hidden rounded-card border border-line bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-lg"
    >
      <div className="relative h-28 bg-brand-900">
        <TriangleField />
        <AlmazzIcon
          color="#f49505"
          className="absolute bottom-4 left-5 h-8 w-8 opacity-90"
        />
        <Badge
          variant={STATUS_VARIANT[course.status]}
          className="absolute right-4 top-4 capitalize"
        >
          {course.status}
        </Badge>
      </div>
      <div className="p-5">
        <p className="text-xs font-medium uppercase tracking-wide text-accent-600">
          {label(COURSE_TYPES, course.course_type)}
        </p>
        <h3 className="mt-1 font-semibold text-ink group-hover:text-brand-700">
          {course.title}
        </h3>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge variant="brand">{label(COURSE_LEVELS, course.level)}</Badge>
          <Badge variant="outline">
            {label(COURSE_LANGUAGES, course.language)}
          </Badge>
          <span className="inline-flex items-center gap-1 text-xs text-ink-faint">
            <Clock className="h-3 w-3" />
            from {course.start_date}
          </span>
        </div>
      </div>
    </Link>
  );
}
