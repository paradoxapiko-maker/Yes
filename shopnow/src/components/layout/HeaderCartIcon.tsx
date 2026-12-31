interface HeaderCartIconProps {
  className?: string;
  strokeWidth?: number;
}

export default function HeaderCartIcon({
  className = "h-[21px] w-[21px]",
  strokeWidth = 1.5,
}: HeaderCartIconProps) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12.5 22H10C6.70017 22 5.05025 22 4.02513 20.9749C3 19.9497 3 18.2998 3 15V11C3 9.11438 3 8.17157 3.58579 7.58579C4.17157 7 5.11438 7 7 7H15C16.8856 7 17.8284 7 18.4142 7.58579C19 8.17157 19 9.11438 19 11V13"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15 9.5C15 5.63401 13.2091 2 11 2C8.79086 2 7 5.63401 7 9.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 17.8333C14 19.8824 17.5 22 17.5 22C17.5 22 21 19.8824 21 17.8333C21 16.8208 20.2632 16 19.25 16C18.725 16 18.2 16.1765 17.5 16.8824C16.8 16.1765 16.275 16 15.75 16C14.7368 16 14 16.8208 14 17.8333Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
