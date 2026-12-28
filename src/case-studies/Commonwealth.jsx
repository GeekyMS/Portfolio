import { Link } from 'react-router-dom';
import PipelineDiagram from '../components/diagrams/PipelineDiagram';

export default function Commonwealth() {
    return (
        <>
            <div className="prose">
                <p className="pull">
                    Somewhere in roughly 100,000 photos of ecological restoration work is the one a staff member
                    needs.
                </p>
                <p>
                    The time saved in the pilot belongs to the whole team, and to the staff who tried the pilot. The search box is
                    the part they saw. A lot of my work went into what happened before anyone searched: getting each
                    photo described, stored and queryable, and not losing any of them on the way.
                </p>

                <h2 id="my-part">My part</h2>
                <p>
                    I spent May to August 2026 as an AI software engineering intern at the Massachusetts Executive
                    Office of Technology Services and Security. I worked mostly on three things:
                </p>
                <ul>
                    <li>the ingestion pipeline that turns an uploaded photo into searchable metadata,</li>
                    <li>prompt caching on the text-to-SQL search endpoint,</li>
                    <li>enterprise single sign-on for agency staff.</li>
                </ul>

                <h2 id="ingestion">Before anyone searches</h2>
                <p>
                    The first version anyone draws is image → model → tags → database, all in one call. That works
                    for one photo in a notebook. It’s less clear what it does when 300 photos arrive in the same
                    minute, or when the model call fails halfway through.
                </p>
                <p>
                    So the upload and the model call happen in different places. A photo landing in S3 puts a
                    message on an SQS queue, and for the person uploading it, that’s the end. A Lambda function
                    takes messages off the queue, sends each image to a vision-language model on Bedrock, and
                    writes what comes back to Aurora PostgreSQL. Search runs against those rows.
                </p>
            </div>

            <figure className="wide figure">
                <PipelineDiagram />
                <figcaption className="caption">
                    Follow one photo through ingestion. The services are the ones we used. Each scenario’s failures,
                    its retry limit of three and its burst of 300 are examples, not production settings.
                </figcaption>
            </figure>

            <div className="prose">
                <h2 id="failures">When a call fails</h2>
                <p>
                    SQS only deletes a message once the worker reports success. If the Bedrock call fails, the
                    message comes back after its visibility timeout and is tried again. If it keeps failing past
                    the queue’s receive limit, it moves to a dead-letter queue instead of holding up the photos
                    behind it, and waits there for someone to look at it.
                </p>
                <p>
                    In burst tests of 300 and more images at once, no jobs failed. That describes the bursts we
                    ran, not every load the system could ever see.
                </p>

                <h2 id="cost">Cost</h2>
                <p>
                    The cost saving came from search, not from tagging. Search turns a typed question into SQL over
                    the metadata. Every one of those requests begins with the same long prefix, the part of the
                    prompt that sets up the task and the schema, followed by the question itself. Prefix caching
                    lets the model reuse that shared part instead of processing it from scratch each time. On the
                    text-to-SQL calls it cut token cost by about 56%.
                </p>
                <p>
                    Tagging images on the way in is a separate cost, and that 56% says nothing about it.
                </p>

                <h2 id="access">Access</h2>
                <p>Staff sign in through the agency’s enterprise single sign-on, which I integrated.</p>

                <p>
                    I’m reading <em>Designing Data-Intensive Applications</em> partly because of this project. The
                    question I brought to it is in a <Link to="/notes/ddia">reading note</Link>: when does a queue
                    make a system more reliable, and when does it only move the complexity somewhere else?
                </p>
            </div>
        </>
    );
}
