import React, { useState, useEffect } from 'react';
import './SeatBooking.css';

const SEAT_STATUS = {
    AVAILABLE: 'available',
    SELECTED: 'selected',
    BOOKED: 'booked'
};

const SEAT_PRICES = {
    PREMIUM: 1000,  // Rows A-C (0-2)
    STANDARD: 750,  // Rows D-F (3-5)
    ECONOMY: 500    // Rows G-H (6-7)
};

const MAX_SEATS_PER_BOOKING = 8;
const STORAGE_KEY = 'greenstitch-booked-seats';

const SeatBooking = () => {
    const ROWS = 8;
    const SEATS_PER_ROW = 10;

    const initializeSeats = () => {
        const seats = [];
        // Load booked seats from localStorage
        const bookedSeats = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        const bookedSet = new Set(bookedSeats);

        for (let row = 0; row < ROWS; row++) {
            const rowSeats = [];
            for (let seat = 0; seat < SEATS_PER_ROW; seat++) {
                const seatId = `${row}-${seat}`;
                rowSeats.push({
                    id: seatId,
                    row: row,
                    seat: seat,
                    status: bookedSet.has(seatId) ? SEAT_STATUS.BOOKED : SEAT_STATUS.AVAILABLE
                });
            }
            seats.push(rowSeats);
        }
        return seats;
    };

    const [seats, setSeats] = useState(initializeSeats());
    const [errorMessage, setErrorMessage] = useState('');

    // Clear error message after 3 seconds
    useEffect(() => {
        if (errorMessage) {
            const timer = setTimeout(() => setErrorMessage(''), 3000);
            return () => clearTimeout(timer);
        }
    }, [errorMessage]);

    // Get seat price based on row
    const getSeatPrice = (row) => {
        if (row >= 0 && row <= 2) return SEAT_PRICES.PREMIUM;    // Rows A-C
        if (row >= 3 && row <= 5) return SEAT_PRICES.STANDARD;   // Rows D-F
        if (row >= 6 && row <= 7) return SEAT_PRICES.ECONOMY;    // Rows G-H
        return 0;
    };

    // Count selected seats
    const getSelectedCount = () => {
        return seats.flat().filter(seat => seat.status === SEAT_STATUS.SELECTED).length;
    };

    // Count booked seats
    const getBookedCount = () => {
        return seats.flat().filter(seat => seat.status === SEAT_STATUS.BOOKED).length;
    };

    // Count available seats
    const getAvailableCount = () => {
        return seats.flat().filter(seat => seat.status === SEAT_STATUS.AVAILABLE).length;
    };

    // Calculate total price of selected seats
    const calculateTotalPrice = () => {
        return seats.flat()
            .filter(seat => seat.status === SEAT_STATUS.SELECTED)
            .reduce((total, seat) => total + getSeatPrice(seat.row), 0);
    };

    // Check if selecting a seat would create an isolated available seat in the row
    const wouldCreateIsolatedSeat = (rowSeats, seatIndex, newStatus) => {
        // Create a copy of the row with the proposed change
        const simulatedRow = rowSeats.map((seat, idx) => ({
            ...seat,
            status: idx === seatIndex ? newStatus : seat.status
        }));

        // Check each available seat in the row
        for (let i = 0; i < simulatedRow.length; i++) {
            if (simulatedRow[i].status === SEAT_STATUS.AVAILABLE) {
                // Check if this available seat is isolated between selected/booked seats
                const leftSeat = i > 0 ? simulatedRow[i - 1] : null;
                const rightSeat = i < simulatedRow.length - 1 ? simulatedRow[i + 1] : null;

                const leftIsSelectedOrBooked = leftSeat && 
                    (leftSeat.status === SEAT_STATUS.SELECTED || leftSeat.status === SEAT_STATUS.BOOKED);
                const rightIsSelectedOrBooked = rightSeat && 
                    (rightSeat.status === SEAT_STATUS.SELECTED || rightSeat.status === SEAT_STATUS.BOOKED);

                // If available seat has selected/booked on both sides, it's isolated
                if (leftIsSelectedOrBooked && rightIsSelectedOrBooked) {
                    return true;
                }
            }
        }
        return false;
    };

    const handleSeatClick = (row, seatIndex) => {
        const clickedSeat = seats[row][seatIndex];

        // Cannot select booked seats
        if (clickedSeat.status === SEAT_STATUS.BOOKED) {
            return;
        }

        // If seat is already selected, deselect it
        if (clickedSeat.status === SEAT_STATUS.SELECTED) {
            // Check if deselecting would create an isolated seat
            if (wouldCreateIsolatedSeat(seats[row], seatIndex, SEAT_STATUS.AVAILABLE)) {
                setErrorMessage('Cannot deselect: would leave an isolated available seat');
                return;
            }

            setSeats(prevSeats => {
                const newSeats = prevSeats.map(r => r.map(s => ({ ...s })));
                newSeats[row][seatIndex].status = SEAT_STATUS.AVAILABLE;
                return newSeats;
            });
            setErrorMessage('');
            return;
        }

        // Check max seats limit
        if (getSelectedCount() >= MAX_SEATS_PER_BOOKING) {
            setErrorMessage(`Cannot select more than ${MAX_SEATS_PER_BOOKING} seats per booking`);
            return;
        }

        // Check if selecting would create an isolated available seat
        if (wouldCreateIsolatedSeat(seats[row], seatIndex, SEAT_STATUS.SELECTED)) {
            setErrorMessage('Cannot select: would leave an isolated available seat');
            return;
        }

        // Select the seat
        setSeats(prevSeats => {
            const newSeats = prevSeats.map(r => r.map(s => ({ ...s })));
            newSeats[row][seatIndex].status = SEAT_STATUS.SELECTED;
            return newSeats;
        });
        setErrorMessage('');
    };

    const handleBookSeats = () => {
        const selectedCount = getSelectedCount();
        if (selectedCount === 0) return;

        const totalPrice = calculateTotalPrice();
        const confirmed = window.confirm(
            `Confirm booking:\n\nSeats: ${selectedCount}\nTotal Price: ₹${totalPrice}\n\nProceed with booking?`
        );

        if (confirmed) {
            // Get currently booked seats from storage
            const existingBooked = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            
            // Get newly selected seats
            const newlyBooked = seats.flat()
                .filter(seat => seat.status === SEAT_STATUS.SELECTED)
                .map(seat => seat.id);

            // Combine and save to localStorage
            const allBooked = [...existingBooked, ...newlyBooked];
            localStorage.setItem(STORAGE_KEY, JSON.stringify(allBooked));

            // Update state
            setSeats(prevSeats => {
                return prevSeats.map(row => 
                    row.map(seat => ({
                        ...seat,
                        status: seat.status === SEAT_STATUS.SELECTED ? SEAT_STATUS.BOOKED : seat.status
                    }))
                );
            });
            setErrorMessage('');
        }
    };

    const handleClearSelection = () => {
        setSeats(prevSeats => {
            return prevSeats.map(row => 
                row.map(seat => ({
                    ...seat,
                    status: seat.status === SEAT_STATUS.SELECTED ? SEAT_STATUS.AVAILABLE : seat.status
                }))
            );
        });
        setErrorMessage('');
    };

    const handleReset = () => {
        const confirmed = window.confirm('Are you sure you want to reset all seats? This will clear all bookings.');
        if (confirmed) {
            // Clear localStorage
            localStorage.removeItem(STORAGE_KEY);
            
            // Reset all seats to available
            setSeats(prevSeats => {
                return prevSeats.map(row => 
                    row.map(seat => ({
                        ...seat,
                        status: SEAT_STATUS.AVAILABLE
                    }))
                );
            });
            setErrorMessage('');
        }
    };

    return (
        <div
            className="seat-booking-container"
            id="seat-booking-container"
            data-testid="seat-booking-container"
        >
            <h1 data-testid="app-title">GreenStitch Seat Booking System</h1>

            {errorMessage && (
                <div className="error-message" data-testid="error-message">
                    {errorMessage}
                </div>
            )}

            <div className="info-panel" data-testid="info-panel">
                <div className="info-item" data-testid="available-info">
                    <span className="info-label">Available:</span>
                    <span className="info-value" data-testid="available-count">
                        {getAvailableCount()}
                    </span>
                </div>
                <div className="info-item" data-testid="selected-info">
                    <span className="info-label">Selected:</span>
                    <span className="info-value" data-testid="selected-count">
                        {getSelectedCount()}
                    </span>
                </div>
                <div className="info-item" data-testid="booked-info">
                    <span className="info-label">Booked:</span>
                    <span className="info-value" data-testid="booked-count">
                        {getBookedCount()}
                    </span>
                </div>
            </div>

            <div className="legend" data-testid="legend">
                <div className="legend-item" data-testid="legend-available">
                    <div className="seat-demo available"></div>
                    <span>Available</span>
                </div>
                <div className="legend-item" data-testid="legend-selected">
                    <div className="seat-demo selected"></div>
                    <span>Selected</span>
                </div>
                <div className="legend-item" data-testid="legend-booked">
                    <div className="seat-demo booked"></div>
                    <span>Booked</span>
                </div>
            </div>

            <div className="seat-grid" data-testid="seat-grid">
                {seats.map((row, rowIndex) => {
                    const rowLabel = String.fromCharCode(65 + rowIndex);
                    return (
                        <div
                            key={rowIndex}
                            className="seat-row"
                            data-testid={`seat-row-${rowLabel}`}
                            data-row-index={rowIndex}
                        >
                            <div
                                className="row-label"
                                data-testid={`row-label-${rowLabel}`}
                            >
                                {rowLabel}
                            </div>
                            {row.map((seat, seatIndex) => (
                                <div
                                    key={seat.id}
                                    id={`seat-${seat.id}`}
                                    className={`seat ${seat.status}`}
                                    data-testid="seat"
                                    data-seat-id={seat.id}
                                    data-seat-row={rowLabel}
                                    data-seat-number={seatIndex + 1}
                                    data-seat-status={seat.status}
                                    onClick={() => handleSeatClick(rowIndex, seatIndex)}
                                >
                                    {seatIndex + 1}
                                </div>
                            ))}
                        </div>
                    );
                })}
            </div>

            <div className="pricing-info" data-testid="pricing-info">
                <p data-testid="selected-total">
                    Selected Seats Total:{' '}
                    <strong data-testid="total-price">₹{calculateTotalPrice()}</strong>
                </p>
                <p className="price-note" data-testid="price-note">
                    Premium (A-C): ₹1000 | Standard (D-F): ₹750 | Economy (G-H): ₹500
                </p>
            </div>

            <div className="control-panel" data-testid="control-panel">
                <button
                    className="btn btn-book"
                    id="book-seats-button"
                    data-testid="book-seats-button"
                    onClick={handleBookSeats}
                    disabled={getSelectedCount() === 0}
                >
                    Book Selected Seats ({getSelectedCount()})
                </button>
                <button
                    className="btn btn-clear"
                    id="clear-selection-button"
                    data-testid="clear-selection-button"
                    onClick={handleClearSelection}
                    disabled={getSelectedCount() === 0}
                >
                    Clear Selection
                </button>
                <button
                    className="btn btn-reset"
                    id="reset-all-button"
                    data-testid="reset-all-button"
                    onClick={handleReset}
                >
                    Reset All
                </button>
            </div>
        </div>
    );
};

export default SeatBooking;
