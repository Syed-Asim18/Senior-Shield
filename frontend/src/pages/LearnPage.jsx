import { useState } from 'react'
import GoldenRules from '../components/GoldenRules'
import TopicSearch from '../components/TopicSearch'
import TopicCards from '../components/TopicCards'
import TopicLesson from '../components/TopicLesson'
import LearnNextSteps from '../components/LearnNextSteps'
import { useBundle } from '../context/LanguageContext'
import { filterTopics } from '../utils/topicSearch'

export default function LearnPage() {
  const { edu: EDU_TEXT, learn } = useBundle()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [selectedId, setSelectedId] = useState(null)

  const visibleTopics = filterTopics(learn.topics, query, category)
  const selectedTopic = learn.topics.find((t) => t.id === selectedId)

  const showAll = () => {
    setQuery('')
    setCategory('all')
  }

  return (
    <>
      <section className="learn-hero" aria-labelledby="learn-title">
        <div className="container">
          <p className="badge badge--safe">{EDU_TEXT.badge}</p>
          <h1 id="learn-title">{EDU_TEXT.heroTitle}</h1>
          <p className="learn-hero__lead">{EDU_TEXT.heroLead}</p>
          <p className="learn-hero__reassure">{EDU_TEXT.heroReassure}</p>
        </div>
      </section>

      <GoldenRules />

      <TopicSearch
        query={query}
        onQueryChange={setQuery}
        category={category}
        onCategoryChange={setCategory}
        resultCount={visibleTopics.length}
      />
      <TopicCards topics={visibleTopics} selectedId={selectedId} onSelect={setSelectedId} onShowAll={showAll} />

      {selectedTopic && <TopicLesson topic={selectedTopic} />}

      <LearnNextSteps />
    </>
  )
}
