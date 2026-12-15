import { useEffect } from 'react';
import FilmPlayer from '~/components/react/work/FilmPlayer';
import type { Film } from '~/lib/work';
import { rememberProject } from '~/lib/work-selection';

export default function ProjectFilm({ project }: { project: Film }) {
  useEffect(() => {
    rememberProject(project.id);
  }, [project.id]);
  return (
    <div className="project-film">
      <FilmPlayer projects={[project]} index={0} />
    </div>
  );
}
