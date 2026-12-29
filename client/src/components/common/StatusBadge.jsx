const STATUS_CONFIG = {
  pending: {
    label: 'Applied',
    cls: 'bg-[#B87442] text-white shadow-[0_4px_10px_-3px_rgba(184,116,66,0.4),inset_0_2px_3px_rgba(255,255,255,0.3),inset_0_-3px_5px_rgba(110,60,24,0.45)]',
  },
  contacted: {
    label: 'Contacted',
    cls: 'bg-[#5C3A28] text-white shadow-[0_4px_10px_-3px_rgba(92,58,40,0.4),inset_0_2px_3px_rgba(255,255,255,0.22),inset_0_-3px_5px_rgba(32,16,8,0.5)]',
  },
  not_selected: {
    label: 'Not Selected',
    cls: 'bg-[#856B59] text-white shadow-[0_4px_10px_-3px_rgba(133,107,89,0.4),inset_0_2px_3px_rgba(255,255,255,0.25),inset_0_-3px_5px_rgba(68,52,41,0.45)]',
  },
  reviewed: {
    label: 'Reviewed',
    cls: 'bg-[#5C3A28] text-white shadow-[0_4px_10px_-3px_rgba(92,58,40,0.4),inset_0_2px_3px_rgba(255,255,255,0.22),inset_0_-3px_5px_rgba(32,16,8,0.5)]',
  },
  shortlisted: {
    label: 'Shortlisted',
    cls: 'bg-[#9E1B24] text-white shadow-[0_4px_10px_-3px_rgba(158,27,36,0.45),inset_0_2px_3px_rgba(255,255,255,0.3),inset_0_-3px_5px_rgba(74,9,13,0.5)]',
  },
  interviewed: {
    label: 'Interviewed',
    cls: 'bg-[#3D1E10] text-white shadow-[0_4px_10px_-3px_rgba(61,30,16,0.4),inset_0_2px_3px_rgba(255,255,255,0.2),inset_0_-3px_5px_rgba(15,6,2,0.55)]',
  },
  offered: {
    label: 'Offered',
    cls: 'bg-[#7B1219] text-white shadow-[0_4px_10px_-3px_rgba(123,18,25,0.45),inset_0_2px_3px_rgba(255,255,255,0.28),inset_0_-3px_5px_rgba(52,6,9,0.5)]',
  },
  hired: {
    label: 'Hired',
    cls: 'bg-[#25643E] text-white shadow-[0_4px_10px_-3px_rgba(37,100,62,0.45),inset_0_2px_3px_rgba(255,255,255,0.28),inset_0_-3px_5px_rgba(13,46,26,0.5)]',
  },
  rejected: {
    label: 'Rejected',
    cls: 'bg-[#856B59] text-white shadow-[0_4px_10px_-3px_rgba(133,107,89,0.4),inset_0_2px_3px_rgba(255,255,255,0.25),inset_0_-3px_5px_rgba(68,52,41,0.45)]',
  },
  withdrawn: {
    label: 'Withdrawn',
    cls: 'bg-[#9E8B7B] text-white shadow-[0_4px_10px_-3px_rgba(158,139,123,0.4),inset_0_2px_3px_rgba(255,255,255,0.25),inset_0_-3px_5px_rgba(95,78,64,0.4)]',
  },
  active: {
    label: 'Active',
    cls: 'bg-[#25643E] text-white shadow-[0_4px_10px_-3px_rgba(37,100,62,0.45),inset_0_2px_3px_rgba(255,255,255,0.28),inset_0_-3px_5px_rgba(13,46,26,0.5)]',
  },
  closed: {
    label: 'Closed',
    cls: 'bg-[#856B59] text-white shadow-[0_4px_10px_-3px_rgba(133,107,89,0.4),inset_0_2px_3px_rgba(255,255,255,0.25),inset_0_-3px_5px_rgba(68,52,41,0.45)]',
  },
};

const SIZE_MAP = {
  sm: 'px-2 py-0.5 text-[11px]',
  md: 'px-2.5 py-1 text-xs',
};

const StatusBadge = ({ status, size = 'md' }) => {
  const key = (status || '').toLowerCase();
  const config = STATUS_CONFIG[key] || {
    label: status || 'Unknown',
    cls: 'bg-[#856B59] text-white shadow-[0_4px_10px_-3px_rgba(133,107,89,0.4),inset_0_2px_3px_rgba(255,255,255,0.25),inset_0_-3px_5px_rgba(68,52,41,0.45)]',
  };

  return (
    <span
      className={`inline-flex items-center rounded-lg font-bold tracking-wide uppercase ${config.cls} ${SIZE_MAP[size]}`}
    >
      {config.label}
    </span>
  );
};

export default StatusBadge;
