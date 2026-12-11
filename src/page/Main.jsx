import React from 'react';

import Story from './Story';
import DonorList from './DonorList';
import ShareButtons from './ShareButtons';
import './Main.css';

class Main extends React.Component {
    render() {
        return (
            <div className="mainContent">
                <div className="layoutContainer">
                    <div className="mainColumns">
                        <div className="storyColumn">
                            <Story story={this.props.story} story_html={this.props.story_html} story_use_html={this.props.story_use_html} donors={this.props.donors} />
                        </div>
                        <div className="donorColumn">
                            <DonorList donors={this.props.donors} donorList={this.props.donorList} hasMore={!!this.props.donationCursor} loadingMore={this.props.loadingMore} onLoadMore={this.props.onLoadMore} />
                        </div>
                    </div>
                    <hr />
                    <ShareButtons sharetext={this.props.sharetext} />
                </div>
            </div>
        );
    }
}

export default Main;
