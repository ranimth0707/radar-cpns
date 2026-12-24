const PATHS = {
  beranda: "M4 11 12 4l8 7v9h-5v-6H9v6H4z",
  cek: "M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6zM8.5 12l2.5 2.5 4.5-5",
  tanya: "M4 5h16v12h-9l-4 4v-4H4zM8 9.5h8M8 13h5",
  latihan: "M6 4h12v17H6zM9 2.5h6v3H9zM9 11h6M9 15h4",
  panah: "M5 12h14M13 6l6 6-6 6",
};

export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}
