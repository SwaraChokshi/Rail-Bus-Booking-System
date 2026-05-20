/**
 * Visual seat map — bus grid (2+aisle+2) or train coach layout.
 * Color coding: green=available, red=booked, yellow=locked, blue=selected.
 */
const SeatMap = ({
  seats,
  vehicleType,
  selectedSeatIds,
  onSeatClick,
  loading,
  selectedCoach,
  onCoachChange,
  coaches,
}) => {
  const getSeatStyle = (seat) => {
    const isSelected = selectedSeatIds.includes(seat.id);
    if (isSelected) return 'bg-seatSelected text-white cursor-pointer';
    switch (seat.status) {
      case 'available':
        return 'bg-seatAvailable text-white hover:opacity-90 cursor-pointer';
      case 'booked':
        return 'bg-seatBooked text-white cursor-not-allowed opacity-80';
      case 'locked':
        return 'bg-seatLocked text-white cursor-not-allowed opacity-80';
      case 'locked_by_me':
        return 'bg-seatSelected text-white cursor-pointer';
      default:
        return 'bg-gray-300 cursor-not-allowed';
    }
  };

  const getTooltip = (seat) => {
    if (seat.status === 'booked') return `${seat.seat_number} - Already Booked`;
    if (seat.status === 'locked') return `${seat.seat_number} - Being booked by someone`;
    return `${seat.seat_number} - ${seat.status === 'available' ? 'Available' : 'Selected'}`;
  };

  const handleClick = (seat) => {
    if (seat.status === 'booked' || seat.status === 'locked') return;
    onSeatClick(seat);
  };

  if (loading) {
    return (
      <div className="space-y-3 p-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skeleton h-12 w-full" />
        ))}
      </div>
    );
  }

  const isTrain = vehicleType?.toLowerCase() === 'train';

  const filteredSeats =
    isTrain && selectedCoach
      ? seats.filter((s) => String(s.coach_number) === String(selectedCoach))
      : seats;

  const renderBusLayout = () => {
    const rows = {};
    filteredSeats.forEach((seat) => {
      const row = seat.seat_row_number || parseInt(seat.seat_number) || 1;
      if (!rows[row]) rows[row] = [];
      rows[row].push(seat);
    });

    const sortedRows = Object.keys(rows).sort((a, b) => a - b);

    return (
      <div className="overflow-x-auto">
        <div className="min-w-[280px] mx-auto">
          <div className="text-center mb-4">
            <div className="inline-block bg-gray-400 text-white px-8 py-2 rounded-lg text-sm font-medium">
              Driver
            </div>
          </div>
          {sortedRows.map((rowNum) => {
            const rowSeats = rows[rowNum].sort((a, b) => (a.seat_column_number || 0) - (b.seat_column_number || 0));
            const left = rowSeats.filter((s) => (s.seat_column_number || 0) <= 2);
            const right = rowSeats.filter((s) => (s.seat_column_number || 0) > 2);
            return (
              <div key={rowNum} className="flex items-center justify-center gap-3 mb-2">
                <div className="flex gap-2">
                  {left.map((seat) => (
                    <button
                      key={seat.id}
                      type="button"
                      title={getTooltip(seat)}
                      onClick={() => handleClick(seat)}
                      disabled={seat.status === 'booked' || seat.status === 'locked'}
                      className={`seat-btn ${getSeatStyle(seat)}`}
                    >
                      {seat.seat_number}
                    </button>
                  ))}
                </div>
                <div className="w-8 text-center text-gray-400 text-xs">||</div>
                <div className="flex gap-2">
                  {right.map((seat) => (
                    <button
                      key={seat.id}
                      type="button"
                      title={getTooltip(seat)}
                      onClick={() => handleClick(seat)}
                      disabled={seat.status === 'booked' || seat.status === 'locked'}
                      className={`seat-btn ${getSeatStyle(seat)}`}
                    >
                      {seat.seat_number}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderTrainSeat = (seat, type) => {
    if (!seat) return <div key={`empty-${type}`} className="invisible" />;
    
    const isSelected = selectedSeatIds.includes(seat.id) || seat.status === 'locked_by_me';
    const isAvailable = seat.status === 'available';
    const isLocked = seat.status === 'locked';
    const isBooked = seat.status === 'booked';
    
    let borderColor = 'border-gray-200';
    let bgColor = 'bg-white';
    let accentColor = 'bg-gray-300';
    let textColor = 'text-gray-400';
    let hoverState = '';
    
    if (isSelected) {
      borderColor = 'border-blue-500';
      bgColor = 'bg-blue-50';
      accentColor = 'bg-blue-500';
      textColor = 'text-blue-700';
      hoverState = 'hover:bg-blue-100 hover:shadow-md';
    } else if (isAvailable) {
      borderColor = 'border-gray-200';
      bgColor = 'bg-white';
      accentColor = 'bg-green-500';
      textColor = 'text-gray-800';
      hoverState = 'hover:border-green-400 hover:shadow-lg hover:-translate-y-0.5';
    } else if (isLocked) {
      borderColor = 'border-orange-200';
      bgColor = 'bg-orange-50';
      accentColor = 'bg-orange-400';
      textColor = 'text-orange-700';
    } else if (isBooked) {
      borderColor = 'border-red-200';
      bgColor = 'bg-red-50';
      accentColor = 'bg-red-500';
      textColor = 'text-red-700';
    }

    return (
      <button
        key={seat.id}
        type="button"
        title={getTooltip(seat)}
        onClick={() => handleClick(seat)}
        disabled={isBooked || isLocked}
        className={`relative w-full p-3 sm:py-4 rounded-xl border-2 transition-all duration-300 flex flex-col justify-center items-center gap-1 overflow-hidden group
          ${borderColor} ${bgColor} ${hoverState}
          ${(isBooked || isLocked) ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}
        `}
      >
        <div className={`absolute top-0 left-0 w-full h-1.5 transition-colors duration-300 ${accentColor}`} />
        <span className={`font-bold text-sm sm:text-base mt-1 ${textColor}`}>
          {seat.seat_number}
        </span>
        <span className={`text-[9px] sm:text-[10px] uppercase tracking-wider font-semibold ${isSelected ? 'text-blue-600' : 'text-gray-500'}`}>
          {type.replace('_', ' ')}
        </span>
      </button>
    );
  };

  const renderTrainLayout = () => {
    const compartments = {};
    filteredSeats.forEach((seat) => {
      const match = seat.seat_number?.match(/C\d+-(\d+)/);
      const comp = match ? match[1] : seat.seat_row_number || 1;
      if (!compartments[comp]) compartments[comp] = [];
      compartments[comp].push(seat);
    });

    return (
      <div className="space-y-6 sm:space-y-8 p-1">
        {Object.keys(compartments)
          .sort((a, b) => a - b)
          .map((comp) => {
            const getSeat = (type) => compartments[comp].find((s) => s.seat_type === type);
            const availableCount = compartments[comp].filter(s => s.status === 'available').length;

            return (
              <div key={comp} className="bg-white border border-gray-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden">
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-5 py-3 border-b border-gray-200 flex justify-between items-center">
                  <h4 className="text-sm font-bold text-gray-800 uppercase tracking-wider">
                    Compartment {comp}
                  </h4>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-md border shadow-sm ${availableCount > 0 ? 'bg-white text-green-600 border-green-200' : 'bg-gray-100 text-gray-500 border-gray-200'}`}>
                    {availableCount} {availableCount === 1 ? 'Seat' : 'Seats'} Left
                  </span>
                </div>
                
                <div className="p-4 sm:p-6 flex flex-col sm:flex-row items-stretch gap-4 sm:gap-0 relative">
                  
                  <div className="flex-[3] grid grid-cols-3 gap-2 sm:gap-4 sm:pr-8">
                    {['lower', 'middle', 'upper'].map(type => renderTrainSeat(getSeat(type), type))}
                  </div>

                  <div className="hidden sm:flex flex-col items-center justify-center w-8 shrink-0 relative">
                     <div className="absolute inset-y-0 w-px border-l-2 border-dashed border-gray-200"></div>
                     <span className="bg-white text-gray-400 text-[10px] tracking-widest font-bold py-3 z-10" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>AISLE</span>
                  </div>

                  <div className="sm:hidden w-full flex items-center justify-center relative py-1">
                     <div className="absolute inset-x-0 h-px border-t-2 border-dashed border-gray-200"></div>
                     <span className="bg-white text-gray-400 text-[10px] tracking-widest font-bold px-3 z-10">AISLE</span>
                  </div>

                  <div className="flex-[2] grid grid-cols-2 sm:flex sm:flex-col justify-center gap-2 sm:gap-4 sm:pl-8">
                    {['side_lower', 'side_upper'].map(type => renderTrainSeat(getSeat(type), type))}
                  </div>

                </div>
              </div>
            );
          })}
      </div>
    );
  };

  return (
    <div>
      {isTrain && coaches?.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {coaches.map((coach) => (
            <button
              key={coach}
              type="button"
              onClick={() => onCoachChange(coach)}
              className={`px-4 py-2 rounded-lg font-medium text-sm transition ${
                selectedCoach === coach
                  ? 'bg-primary text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Coach {coach}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-4 mb-4 text-xs">
        <span className="flex items-center gap-1"><span className="w-4 h-4 rounded bg-seatAvailable" /> Available</span>
        <span className="flex items-center gap-1"><span className="w-4 h-4 rounded bg-seatBooked" /> Booked</span>
        <span className="flex items-center gap-1"><span className="w-4 h-4 rounded bg-seatLocked" /> Locked</span>
        <span className="flex items-center gap-1"><span className="w-4 h-4 rounded bg-seatSelected" /> Selected</span>
      </div>

      {isTrain ? renderTrainLayout() : renderBusLayout()}
    </div>
  );
};

export default SeatMap;
