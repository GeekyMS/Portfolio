import { Link } from 'react-router-dom';
import PipelineDiagram from '../components/diagrams/PipelineDiagram';
import SearchFlow from '../components/diagrams/SearchFlow';
import ZoneLookup from '../components/diagrams/ZoneLookup';
import { commonwealth as cw } from '../content/benchmarks';

export default function Commonwealth() {
    return (
        <>
            <div className="prose">
                <p className="pull">
                    Staff had about 100,000 restoration photos to search through, and most of them said almost nothing
                    about themselves.
                </p>
                <p>
                    In acceptance testing, a lookup that used to take about twelve minutes took less than two. That
                    result belongs to the whole team and to the staff who tested it. This page is mostly about what
                    happened to a photo before anyone could search for it.
                </p>

                <h2 id="my-part">My part</h2>
                <p>
                    I spent May to August 2026 as an AI/software engineering intern at the Massachusetts Executive
                    Office of Technology Services and Security. Most of my time went into three things:
                </p>
                <ul>
                    <li>the ingestion pipeline that turns an uploaded photo into searchable metadata,</li>
                    <li>prompt caching on the natural-language search endpoint,</li>
                    <li>sign-in for agency staff, through Cognito and enterprise SSO.</li>
                </ul>
                <p>The rest of the platform shows up here too, since the pieces only make sense together.</p>

                <h2 id="problem">The problem</h2>
                <p>
                    The photos document ecological restoration projects, things like streambank work and culverts.
                    They were stored, but they weren’t findable. A photo had a file name and not much else, so
                    finding “the culvert in Groton from last spring” meant scrolling.
                </p>

                <h2 id="metadata">Why the metadata was hard</h2>
                <p>
                    Nobody is going to hand-tag 100,000 photos, so a model has to look at each one. That makes every
                    upload depend on a call that’s slow compared to the upload itself, and that can fail. The tags
                    also have to come from a fixed vocabulary. If the model describes the same thing in different
                    words each time, search can’t match on it.
                </p>
                <p>
                    Location was a separate problem. Many photos carry GPS coordinates in their EXIF data, but
                    coordinates aren’t what staff search for. They search for a place or a project.
                </p>

                <h2 id="ingestion">Image ingestion</h2>
                <p>
                    The browser uploads the photo straight to S3, then tells the API it’s there. From that point two
                    things happen independently. One path is triggered by S3 itself: it makes a thumbnail, reads the
                    EXIF data and works out where the photo was taken. The other path does the tagging, and that’s
                    the one with the queues. The two don’t wait for each other, so a photo can have its location
                    before its tags or the other way round.
                </p>

                <h2 id="two-queues">Two queues</h2>
                <p>
                    The tagging path has two SQS queues on it, and a successful photo goes through both.
                </p>
                <p>
                    <strong>Queue 1 holds work.</strong> When an upload is confirmed, a small message goes on it:
                    this photo, at this S3 key. That’s the end of the upload for the person doing it. If 300 photos
                    arrive at once, 300 messages wait here instead of 300 model calls starting at the same moment.
                </p>
                <p>
                    <strong>Queue 2 holds results.</strong> The inference worker, a Lambda function, takes a work
                    message, reads the photo from S3, asks a model on Bedrock for tags, and puts the answer on
                    queue 2: this photo, these tags. A second Lambda, the metadata writer, takes it from there and
                    writes the tags into Aurora.
                </p>
                <p>
                    The photo never leaves S3. Only messages about it move. Step through it:
                </p>
            </div>

            <figure className="wide figure">
                <PipelineDiagram />
                <figcaption className="caption">
                    The tagging path, one photo at a time. The stages, their order and the retry limit are the real
                    ones. The runs are illustrations, and the burst view’s rates are made up. Also in the{' '}
                    <Link to="/lab/two-queues">Lab</Link>.
                </figcaption>
            </figure>

            <div className="prose">
                <p>
                    Splitting it in two means each half can fail on its own. If the model call fails, the work
                    message goes back on queue 1 and the model is tried again. If the database write fails, the
                    result is still sitting on queue 2, so the writer can try again without paying for another model
                    call.
                </p>

                <h2 id="inference">Model inference</h2>
                <p>
                    The worker takes one message at a time. It sends the image to a vision-language model on Bedrock
                    along with the approved tag vocabulary, and asks for tags from that list. Bedrock just answers the
                    worker’s request. It’s the worker that puts the result on queue 2, not Bedrock.
                </p>

                <h2 id="geography">Geographic search</h2>
                <p>
                    On the other path, the photo’s EXIF GPS coordinates go to ArcGIS, which answers a point-in-polygon
                    question: which boundary does this point fall inside? That maps photos onto more than{' '}
                    {cw.zones.replace('+', '')} geographic zones, so staff can search by place instead of by
                    coordinates. If someone corrects a photo’s location by hand, a later automatic check doesn’t
                    overwrite it.
                </p>
            </div>

            <figure className="wide figure">
                <ZoneLookup />
                <figcaption className="caption">The map is invented. The lookup is the real mechanism.</figcaption>
            </figure>

            <div className="prose">
                <h2 id="indexes">Indexing the metadata</h2>
                <p>
                    Everything ends up as rows in Aurora PostgreSQL, one per photo. Tags are stored as an array with a
                    GIN index, so “photos that have all of these tags” is an index lookup rather than a scan. The
                    columns people filter and sort by, like dates and status, have ordinary B-tree indexes.
                </p>

                <h2 id="search">Natural-language search</h2>
                <p>
                    Search is a different request path from ingestion, and it uses the model differently. Someone
                    types a question. The model doesn’t write SQL. It turns the question into a structured filter, a
                    project, a date range, some tags, and the backend builds a parameterized query from that and
                    refuses to run anything that isn’t a plain <code>SELECT</code>.
                </p>
            </div>

            <figure className="wide figure">
                <SearchFlow />
                <figcaption className="caption">
                    The search endpoint. Switch between the first and a later request to see what the cache changes.
                </figcaption>
            </figure>

            <div className="prose">
                <h2 id="reliability">Reliability and failure handling</h2>
                <p>
                    Each queue retries on its own. A message is only deleted when the Lambda that took it finishes
                    without an error. Otherwise it becomes visible again after a timeout and gets another try. After
                    three failed receives, the queue moves it to its own dead-letter queue, where it waits for a
                    person instead of blocking the photos behind it. A dashboard shows how deep both dead-letter
                    queues are, which is the practical way to notice tagging is failing before someone reports
                    missing tags.
                </p>
                <p>
                    CloudWatch collects the logs and the tagging success and failure counts. X-Ray tracing needed a
                    small fix: SQS doesn’t carry trace context across a queue by itself, so each send stamps the
                    trace header onto the message. That way one upload’s confirm, tagging and write show up as one
                    trace instead of three unrelated ones. The infrastructure is defined in AWS CDK.
                </p>
                <p>
                    In the burst tests we observed, {cw.burst.size} images at once went through with {cw.burst.failed}{' '}
                    failed jobs. That describes the bursts we ran, not every load the system could see.
                </p>

                <h2 id="auth">Authentication</h2>
                <p>
                    Staff sign in through Cognito and the agency’s enterprise single sign-on. The backend checks the
                    token on every protected request itself, rather than trusting the frontend, and extra review
                    permissions come from group membership in the identity provider.
                </p>

                <h2 id="cost">Cost</h2>
                <p>
                    Every search request starts with the same long block of instructions: the database schema and
                    the tag vocabulary. Only the end changes, today’s date and the question. Bedrock prompt caching
                    lets the model reuse that shared prefix instead of processing it from scratch each time. Measured
                    in CloudWatch, it cut input-token cost on the text-to-SQL endpoint by about{' '}
                    {cw.caching.reduction.replace('~', '')}.
                </p>
                <p>
                    That number is about search only. Tagging photos on the way in is a separate cost, and the{' '}
                    {cw.caching.reduction.replace('~', '')} says nothing about it, or about the system’s total bill.
                </p>

                <h2 id="results">What we measured</h2>
                <dl className="results">
                    <div>
                        <dt className="num">
                            {cw.lookup.before} → {cw.lookup.after}
                        </dt>
                        <dd>to find a photo, in acceptance testing, about {cw.lookup.reduction.replace('~', '')} less time. Team result.</dd>
                    </div>
                    <div>
                        <dt className="num">{cw.burst.failed} failed jobs</dt>
                        <dd>in the {cw.burst.size}-image bursts we tested.</dd>
                    </div>
                    <div>
                        <dt className="num">{cw.caching.reduction}</dt>
                        <dd>lower input-token cost on text-to-SQL search, from prompt caching.</dd>
                    </div>
                    <div>
                        <dt className="num">{cw.zones}</dt>
                        <dd>geographic zones that EXIF GPS coordinates map onto.</dd>
                    </div>
                </dl>

                <p>
                    I’m reading <em>Designing Data-Intensive Applications</em> partly because of this project. The
                    question I brought to it is in a <Link to="/notes/ddia">reading note</Link>: when does a queue
                    make a system more reliable, and when does it only move the complexity somewhere else?
                </p>
            </div>
        </>
    );
}
