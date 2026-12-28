// Numbers that appear on several pages. They should all follow from
// src/content/benchmarks.js, and the derived ones should follow from the measured ones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { archFilter, citationCheck, extraction, matmulCpu, matmulCuda, transformerTraining } from '../src/content/benchmarks.js';
import { getProject, projects } from '../src/content/projects.js';
import { milestones } from '../src/content/milestones.js';
import { status } from '../src/content/status.js';

test('the transformer speedup is computed from the two measured times', () => {
    const [before, after] = transformerTraining.runs;
    assert.equal(before.seconds, 175.585);
    assert.equal(after.seconds, 9.435);
    assert.equal(transformerTraining.speedup, Math.round((before.seconds / after.seconds) * 10) / 10);
    assert.equal(transformerTraining.hardware, 'AMD EPYC 7763');
});

test('the transformer speedup and the standalone kernel benchmarks stay separate', () => {
    const t = getProject('transformer');
    const k = getProject('kernels');
    assert.ok(t.outcomes[0].label.includes('CPU'));
    assert.ok(!t.outcomes.some((o) => o.value.includes('GFLOP')));
    assert.ok(k.outcomes.some((o) => o.value === `${matmulCuda.gflops} GFLOP/s` && o.label.includes('CUDA')));
    assert.ok(!k.outcomes.some((o) => o.value === `${transformerTraining.speedup}×`));
});

test('the CPU matmul speedups follow from the measured times', () => {
    const [naive, transposed, tiled] = matmulCpu.rows;
    assert.equal(Math.round((naive.ms / transposed.ms) * 100) / 100, transposed.speedup);
    assert.equal(Math.round((naive.ms / tiled.ms) * 100) / 100, tiled.speedup);
});

test('citation detection count matches the rate', () => {
    assert.equal(Math.round((citationCheck.detected / citationCheck.injected) * 1000) / 1000, citationCheck.rate);
});

test('extraction percentages match the paper counts', () => {
    assert.equal(Math.round((extraction.before / extraction.papers) * 100), 64);
    assert.equal(Math.round((extraction.after / extraction.papers) * 100), 76);
});

test('ARCH Lab speedups keep their workloads', () => {
    const p = getProject('arch-lab');
    for (const r of archFilter.results) {
        assert.ok(p.outcomes.some((o) => o.value === r.speedup && o.label.toLowerCase().includes(r.workload.toLowerCase())));
    }
});

test('every milestone and related link points at a real project', () => {
    const slugs = new Set(projects.map((p) => `/work/${p.slug}`));
    for (const m of milestones) {
        assert.ok(slugs.has(m.href), m.href);
        for (const r of m.related || []) assert.ok(slugs.has(r.href), r.href);
    }
    assert.equal(milestones.length, 6);
    assert.equal(milestones.at(-1).href, '/work/minios');
    const gpu = milestones.find((m) => m.id === 'kernels');
    assert.ok(gpu.related.some((r) => r.href === '/work/arch-lab'));
});

test('the homepage has three flagship projects, each with a 3–5 sentence description', () => {
    const flagship = projects.filter((p) => p.tier === 1).map((p) => p.slug);
    assert.deepEqual(flagship.sort(), ['commonwealth', 'minios', 'transformer']);
    for (const p of projects.filter((x) => x.tier === 1)) {
        const sentences = p.featured.join(' ').split(/(?<=[.!?])\s+(?=[A-Z0-9])/).length;
        assert.ok(sentences >= 3 && sentences <= 5, `${p.slug}: ${sentences}`);
    }
});

test('substantial projects have 60–120 words for the archive', () => {
    for (const p of projects.filter((x) => x.tier)) {
        const words = p.about.split(/\s+/).length;
        assert.ok(words >= 60 && words <= 120, `${p.slug}: ${words}`);
    }
});

test('GitHub links point at the current repositories', () => {
    const links = projects.flatMap((p) => p.links.map((l) => l.href));
    assert.ok(links.includes('https://github.com/GeekyMS/Project-Sentinel-Autonomous-AI-Cybersecurity-Agent'));
    assert.ok(!links.some((h) => h.endsWith('/Autonomous-AI-Cybersecurity-Agent')));
    for (const repo of ['MiniOS', 'PersonalTransformer', 'CUDA-learning', 'Project-Scribe', 'PennyWise-Hackher413']) {
        assert.ok(links.includes(`https://github.com/GeekyMS/${repo}`), repo);
    }
});

test('planned CUDA work is not listed as a completed outcome', () => {
    const k = getProject('kernels');
    assert.ok(!k.outcomes.some((o) => /softmax|histogram|SpMV|reduction/i.test(o.label)));
});

test('the incoming internship is a status line, not a project with invented outcomes', () => {
    assert.equal(status.next.state, 'incoming');
    assert.ok(!projects.some((p) => /solidworks|dassault/i.test(JSON.stringify(p))));
    for (const slug of status.current) assert.ok(getProject(slug), slug);
});

test('projects reference real related entries', () => {
    for (const p of projects) for (const s of p.see || []) assert.ok(getProject(s), `${p.slug} → ${s}`);
});
