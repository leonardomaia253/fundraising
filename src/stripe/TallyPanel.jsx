import React from 'react';
import "./TallyPanel.css";

class TallyPanel extends React.Component {
    constructor(props) {
        super(props);
        this.handleDonationChange = this.handleDonationChange.bind(this);
    }

    handleDonationChange(e) {
        this.props.onDonationChange(e.target.value);
    }

    render() {
        const donationAmount = this.props.donationAmount;
        const donationTotal = this.props.donationTotal;
        const showError = this.props.donationInputError && this.props.donationInputTouched;

        return(

            <div className="tallypanelcontainer">
                <div className="tallypanelheading" id="donationAmountLabel">
                    Your Donation:
                </div>

                <div className="donationInputBox">
                    <span className={"currencySymbol " + (showError ? " error" : "")}>$</span>
                    <input
                        type="number"
                        min="1"
                        max="10000"
                        step="0.01"
                        aria-labelledby="donationAmountLabel"
                        aria-invalid={!!showError}
                        aria-describedby={showError ? "donationAmountHelp donationAmountError" : "donationAmountHelp"}
                        id="donation_input"
                        value={this.props.donationInput}
                        onChange={this.handleDonationChange}
                        className={showError ? "error" : ""}
                        autoFocus
                        ref={input => this.textDonationInput = input} />
                    {showError && <p id="donationAmountError" className="error" role="alert">Enter a donation from $1.00 to $10,000.00.</p>}
                </div>

                <div className="tallycalculations">
                    <div className="tallycalculationsitem">
                        Donation Amount: {donationAmount.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
                    </div>
                    <div className="tallycalculationsitem">
                        Processing fees: deducted by the processor
                    </div>
                    <div className="tallycalculationsitem emphasis">
                    <strong>Card Charge:</strong> {donationTotal.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
                    </div>
                </div>

                <div className="feeinfotext" id="donationAmountHelp">
                    The amount entered is charged to your card. Processor fees are deducted from the donation; actual fees vary by account, payment method, and region.
                </div>
            </div>

        );
    }

}

export default TallyPanel;
