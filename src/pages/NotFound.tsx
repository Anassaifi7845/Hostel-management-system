import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { buttonStyles } from '../components/ui/primitives';

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-navy/[0.05] text-navy">
        <Compass className="size-5" aria-hidden />
      </span>
      <p className="mt-4 font-mono text-[11px] tracking-[0.16em] text-faint uppercase">Error 404</p>
      <h1 className="mt-1.5 text-[1.7rem] font-semibold sm:text-[2rem]">This page went missing</h1>
      <p className="mt-2 max-w-md text-[13.5px] leading-relaxed text-muted">
        The link may be out of date. You can head back to the homepage, or track a complaint
        directly if you have the ID.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        <Link to="/" className={buttonStyles({ size: 'md' })}>
          <ArrowLeft className="size-4" aria-hidden />
          Back home
        </Link>
        <Link to="/track" className={buttonStyles({ variant: 'secondary', size: 'md' })}>
          Track a complaint
        </Link>
      </div>
    </div>
  );
}
