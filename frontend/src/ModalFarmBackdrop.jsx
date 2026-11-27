export default function ModalFarmBackdrop() {
  return (
    <div className="modal-farm-backdrop" aria-hidden="true">
      <svg className="modal-farm-backdrop__item modal-farm-backdrop__chicken opacity-10 motion-reduce:animate-none" viewBox="0 0 64 64">
        <path d="M17 45c-5-2-8-6-8-12 0-8 7-14 16-14 3-7 12-10 19-6 7 4 10 12 7 20-2 7-8 12-16 12H20c-1 0-2 0-3 0Z" fill="currentColor" />
        <path d="M22 20c-1-4 0-7 3-8 2 2 3 4 2 7m4-1c0-4 2-7 5-7 2 3 2 6 0 9" fill="currentColor" />
        <path d="m52 28 8 4-8 4" fill="#ffcf00" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
        <circle cx="45" cy="25" r="1.5" fill="#14281d" />
        <path d="m26 45-2 6m12-6 2 6m-17 0h8m7 0h7" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      </svg>
      <svg className="modal-farm-backdrop__item modal-farm-backdrop__duck opacity-10 motion-reduce:animate-none" viewBox="0 0 64 64">
        <path d="M11 40c0-9 9-16 22-16 10 0 18 5 20 13 2 8-4 14-14 14H24c-8 0-13-4-13-11Z" fill="currentColor" />
        <path d="M35 26c-2-7 1-14 7-15 6 3 8 9 5 15" fill="currentColor" />
        <path d="m47 23 10 3-9 5" fill="#ffcf00" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
        <circle cx="44" cy="19" r="1.5" fill="#14281d" />
        <path d="m25 51-1 5m13-5 1 5m-8 0h-6m17 0h-6" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      </svg>
      <svg className="modal-farm-backdrop__item modal-farm-backdrop__goose opacity-10 motion-reduce:animate-none" viewBox="0 0 64 64">
        <path d="M11 43c2-9 13-14 26-11 9 2 14 8 13 14-1 6-7 9-16 7l-14-3c-7-1-10-4-9-7Z" fill="currentColor" />
        <path d="M35 33c-1-8 0-16 6-20 4-3 9-2 12 1-5 2-7 5-7 10l3 9" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5" />
        <path d="m49 18 10 2-8 5" fill="#ffcf00" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
        <circle cx="48" cy="15" r="1.5" fill="#14281d" />
        <path d="m25 51-1 5m13-3 1 3m-8 0h-6m17 0h-6" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      </svg>
      <svg className="modal-farm-backdrop__item modal-farm-backdrop__egg modal-farm-backdrop__egg--one opacity-15 motion-reduce:animate-none" viewBox="0 0 48 56">
        <path d="M24 4C15 4 8 20 8 33a16 16 0 0 0 32 0C40 20 33 4 24 4Z" fill="#ffcf00" stroke="currentColor" strokeWidth="2" />
      </svg>
      <svg className="modal-farm-backdrop__item modal-farm-backdrop__egg modal-farm-backdrop__egg--two opacity-10 motion-reduce:animate-none" viewBox="0 0 48 56">
        <path d="M24 4C15 4 8 20 8 33a16 16 0 0 0 32 0C40 20 33 4 24 4Z" fill="#feefe5" stroke="currentColor" strokeWidth="2" />
        <path d="m19 34 5 4 5-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      </svg>
    </div>
  );
}
