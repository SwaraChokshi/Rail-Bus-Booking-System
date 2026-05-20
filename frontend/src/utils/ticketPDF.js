/**
 * Generates downloadable PDF ticket using jsPDF.
 */
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const downloadTicketPDF = (booking) => {
  const doc = new jsPDF();
  const passengers = booking.passengers || [];

  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('RailBus Booking System', 105, 20, { align: 'center' });

  doc.setFontSize(16);
  doc.text(`PNR: ${booking.pnr_number}`, 105, 35, { align: 'center' });

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  const depDate = booking.departure_datetime?.split(' ')[0] || booking.departure_datetime?.split('T')[0] || '';
  const depTime = booking.departure_datetime?.split(' ')[1]?.slice(0, 5) || '';
  const arrTime = booking.arrival_datetime?.split(' ')[1]?.slice(0, 5) || '';

  doc.text(`Route: ${booking.source_city} → ${booking.destination_city}`, 20, 50);
  doc.text(`Date: ${depDate}`, 20, 58);
  doc.text(`Departure: ${depTime}  |  Arrival: ${arrTime}`, 20, 66);
  doc.text(`Vehicle: ${booking.vehicle_name} (${booking.vehicle_number})`, 20, 74);
  doc.text(`Status: ${booking.status}`, 20, 82);

  autoTable(doc, {
    startY: 90,
    head: [['Seat', 'Passenger Name', 'Age', 'Gender']],
    body: passengers.map((p) => [
      p.seat_number,
      p.passenger_name,
      p.passenger_age,
      p.passenger_gender,
    ]),
  });

  const finalY = doc.lastAutoTable.finalY + 10;
  doc.setFont('helvetica', 'bold');
  doc.text(`Total Amount Paid: ₹${parseFloat(booking.total_amount).toFixed(2)}`, 20, finalY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const instructions = [
    'Important Instructions:',
    '• Arrive at least 30 minutes before departure',
    '• Carry valid government-issued ID proof',
    '• Ticket is non-transferable',
  ];
  instructions.forEach((line, i) => {
    doc.text(line, 20, finalY + 12 + i * 6);
  });

  doc.setFontSize(8);
  doc.text(`Generated on ${new Date().toLocaleString()}`, 20, 280);

  doc.save(`PNR_${booking.pnr_number}.pdf`);
};
