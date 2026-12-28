import { DataVaultFlows } from '../components/diagrams/ProjectFigures';

export default function DataVault() {
    return (
        <>
            <div className="prose">
                <p>
                    DataVault was our HackUMass XIII project. We wanted to explore how someone could ask questions about
                    sensitive records without sending raw personal information straight to a language model.
                </p>
                <p>
                    We built a pipeline that anonymizes identifying information before storage, encrypts the resulting
                    records, and builds a searchable representation for retrieval. It brought together a gRPC backend,
                    PostgreSQL, vector search with ChromaDB, and a language-model query interface, running in Docker on
                    Vultr. It was a team build over a weekend, and the repository lives on a teammate’s account.
                </p>

                <h2 id="flows">Two flows</h2>
                <p>
                    It’s easiest to see as two separate paths. One puts data in. The other answers questions. The thing to
                    notice is where the personal information stops.
                </p>
            </div>

            <figure className="wide figure">
                <DataVaultFlows />
            </figure>

            <div className="prose">
                <h2 id="encryption-vs-anonymization">Encryption and anonymization do different jobs</h2>
                <p>
                    These two get mixed up, so it’s worth being precise. AES-256 encryption is about the data at rest: if
                    someone gets hold of the database, they get ciphertext. But a language model can’t do anything useful
                    with ciphertext, and DataVault doesn’t ask it to. There’s no homomorphic encryption here, and the
                    model never operates on encrypted data.
                </p>
                <p>
                    What keeps personal details away from the model is the anonymization step at the start of ingestion,
                    which finds identifiers and swaps them for stand-in values before anything is stored or embedded. Retrieval and the
                    model only ever see that anonymized text. That reduces the exposure a lot, but it’s substitution,
                    not a mathematical guarantee: a record with enough unusual detail could still point to a
                    person.
                </p>
            </div>
        </>
    );
}
