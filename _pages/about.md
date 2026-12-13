---
permalink: /
title: ""
description: "Ricardo Macedo is an Assistant Researcher at INESC TEC and Invited Assistant Professor at the University of Minho, working on storage and operating systems for cloud and HPC infrastructures."
author_profile: true
redirect_from: 
  - /about/
  - /about.html
---
{% comment %}
  Home page. Only the intro is written here; the sections below are built from
  _data/publications.json (selected papers), _data/news.yml and _data/projects.yml.
{% endcomment %}

I am an **Assistant Researcher** at [INESC TEC](https://www.inesctec.pt/en) and an **Invited Assistant Professor** at the [University of Minho](https://www.uminho.pt/EN), where I work on **storage** and **operating systems** in the [Distributed Storage Research (DSR)](https://dsr-haslab.github.io/) team at INESC TEC. Together with my team, I design building blocks that meet the *performance*, *reliability*, and *sustainability* needs of modern large-scale infrastructures, from cloud datacenters to HPC supercomputers.

<p class="note"><strong>Prospective PhD students and postdocs:</strong> I do not have open positions for PhD students for Fall 2027. Postdocs who bring their own funding (e.g., MSCA or FCT fellowships) are welcome to reach out. Please <a href="{{ site.baseurl }}/prospective/">read this</a> before sending an email.</p>

Selected publications
===
<div class="pubs-selected home-pubs">
{% assign selected = site.data.publications | where: "selected", true %}
{% for p in selected limit: 5 %}{% include pub-compact.html p=p %}{% endfor %}
</div>
<p class="pubs-more"><a href="{{ site.baseurl }}/publications/">All publications &rarr;</a></p>

Recent news
===
{% include news-list.html limit=3 %}
<p class="pubs-more"><a href="{{ site.baseurl }}/news/">All news &rarr;</a></p>

Ongoing projects
===
<ul class="projlist homeproj">
{% for pr in site.data.projects %}{% unless pr.end or pr.home == false %}<li>
  <span class="projlist__acr">{{ pr.acronym }}</span>
  <span class="homeproj__name">{{ pr.name }}</span>
  <span class="projlist__role{% if pr.role contains 'PI' %} is-lead{% endif %}">{{ pr.role }}</span>
</li>{% endunless %}{% endfor %}
</ul>
<p class="pubs-more"><a href="{{ site.baseurl }}/projects/">All projects &rarr;</a></p>

<!-- 
Education
===
**Ph.D --- MAP-i Doctoral Program in Computer Science**    
Thesis: *"User-level Software-Defined Storage Data Planes."*    
Supervised by [Prof. João Paulo](https://jtpaulo.github.io/) and [Prof. José Pereira](https://www.inesctec.pt/en/people/jose-orlando-pereira).    
Universities of Minho, Aveiro, and Porto.    
2017 --- 2023

**MSc --- Integrated Master in Computer Science**    
Thesis: *"Secure Computation in NoSQL Databases."*    
Supervised by [Prof. João Paulo](https://jtpaulo.github.io/) and [Prof. Rui Oliveira](https://www.inesctec.pt/en/people/rui-carlos-oliveira).    
University of Minho.    
2011 --- 2017

*** -->

<!-- Experience
===
**Assistant Researcher, HASLab INESC TEC.**    
Research in storage and operating systems for modern, large-scale I/O infrastructures.   
2023 --- present

**Researcher (PhD student), HASLab INESC TEC.**    
Research in distributed storage systems, namely Software-Defined Storage, local and distributed storage systems, and user-space technologies.    
2018 --- 2023

**Research Intern, [AIST](https://www.aist.go.jp/index_en.html).**    
Supervisor: Jason Haga    
Research and development a Software-Defined Storage data plane for ensuring dynamic per-application bandwidth guarantees under shared storage in the ABCI supercomputer (in collaboration with Jason Haga and Yusuke Tanimura).    
2020.08 --- 2020.09

**Researcher (MSc student), HASLab INESC TEC.**    
Research in secure computation in NoSQL and SQL databases to provide flexible performance and security over cloud-based databases systems.    
2016 --- 2017

*** -->
